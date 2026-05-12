from django.shortcuts import render
import json
import hmac
import hashlib
from datetime import datetime, timedelta
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.conf import settings
from .models import Subscription, SubscriptionHistory, PaddleWebhookEvent
from .serializers import SubscriptionSerializer, BillingCycleSerializer, SubscriptionHistorySerializer
from apps.login.models import User
import traceback
from mongoengine.errors import NotUniqueError

class SubscriptionView(APIView):
    permission_classes = [IsAuthenticated]

    def get_current_subscription(self, user):
        try:
            print(f"正在获取用户 {user.email} 的订阅信息")
            subscription = Subscription.objects(user=user, status='active').first()
            print(f"查询到的订阅信息: {subscription}")
            
            if not subscription:
                print("未找到活跃订阅，返回免费计划信息")
                return {
                    'id': '',
                    'currentPlan': 'free',
                    'autoRenew': False,
                    'status': 'active'
                }
            
            subscription_data = {
                'id': str(subscription.id),
                'currentPlan': subscription.plan_type,
                'autoRenew': not subscription.cancel_at_period_end,
                'status': subscription.status
            }
            print(f"返回订阅数据: {subscription_data}")
            return subscription_data
            
        except Exception as e:
            print(f"获取订阅信息时出错: {str(e)}")
            print(f"错误详情: {traceback.format_exc()}")
            return None

    def get(self, request):
        try:
            subscription_data = self.get_current_subscription(request.user)
            if subscription_data is None:
                return Response(
                    {'error': 'Failed to fetch subscription'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
            
            # 更新用户信息中的订阅状态
            user_data = {
                'id': str(request.user.id),
                'email': request.user.email,
                'username': request.user.username,
                'is_verified': request.user.is_verified,
                'avatar_url': request.user.avatar_url,
                'display_name': request.user.display_name,
                'is_premium': subscription_data['currentPlan'] != 'free'
            }
            
            return Response({
                'subscription': subscription_data,
                'user': user_data
            })
            
        except Exception as e:
            print(f"处理订阅请求时出错: {str(e)}")
            return Response(
                {'error': 'Failed to process subscription request'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

def format_datetime(dt):
    """格式化日期时间为友好格式"""
    if not dt:
        return None
    return dt.strftime("%Y-%m-%d %H:%M")

class BillingCycleView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # 获取用户的所有有效订阅（包括已取消但未过期的）
            subscriptions = Subscription.objects(
                user=request.user, 
                current_period_end__gt=datetime.utcnow()
            ).order_by('current_period_end')
            
            if not subscriptions:
                # 如果没有订阅，返回空的账单周期
                billing_cycle = {
                    'startDate': None,
                    'endDate': None,
                    'nextBillingDate': None,
                    'remainingDays': 0,
                    'totalDays': 0,
                    'percentRemaining': 0
                }
            else:
                now = datetime.utcnow()
                
                # 找出最早的开始日期和最晚的结束日期
                earliest_start = min(sub.current_period_start for sub in subscriptions)
                latest_end = max(sub.current_period_end for sub in subscriptions)
                
                # 计算总天数
                total_days = sum((sub.current_period_end - sub.current_period_start).days for sub in subscriptions)
                
                # 计算剩余天数（所有订阅的剩余天数之和）
                remaining_days = sum(max(0, (sub.current_period_end - now).days) for sub in subscriptions)
                
                # 计算剩余百分比
                percent_remaining = int((remaining_days / total_days) * 100) if total_days > 0 else 0
                
                # 确定下一个账单日期（如果有自动续订的订阅）
                active_auto_renew_sub = Subscription.objects(
                    user=request.user, 
                    status='active',
                    cancel_at_period_end=False
                ).order_by('current_period_end').first()
                
                next_billing_date = format_datetime(active_auto_renew_sub.current_period_end) if active_auto_renew_sub else None
                
                billing_cycle = {
                    'startDate': format_datetime(earliest_start),
                    'endDate': format_datetime(latest_end),
                    'nextBillingDate': next_billing_date,
                    'remainingDays': remaining_days,
                    'totalDays': total_days,
                    'percentRemaining': percent_remaining
                }
            
            serializer = BillingCycleSerializer(billing_cycle)
            return Response(serializer.data)
        except Exception as e:
            print(f"Error getting billing cycle: {e}")
            print(f"Error details: {traceback.format_exc()}")
            return Response(
                {'error': 'Failed to fetch billing cycle'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class SubscriptionHistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # 获取所有历史记录并按创建时间降序排序
            history = SubscriptionHistory.objects(user=request.user).order_by('-created_at')
            
            # 使用集合来跟踪已处理的订阅ID，避免重复
            processed_subscriptions = set()
            history_data = []
            
            for record in history:
                # 对于每个订阅，只显示最新的一条记录
                subscription_id = str(record.subscription.id)
                
                # 如果这个订阅已经处理过，跳过
                if subscription_id in processed_subscriptions:
                    continue
                
                processed_subscriptions.add(subscription_id)
                
                # 计算总金额 = 单价 × 数量
                quantity = record.quantity if hasattr(record, 'quantity') else 1
                total_amount = record.amount * quantity
                
                history_data.append({
                    'id': str(record.id),
                    'type': self.get_plan_type_display(record.plan_type),
                    'startDate': format_datetime(record.subscription.current_period_start),
                    'endDate': format_datetime(record.subscription.current_period_end),
                    'status': self.get_status_display(record.subscription.status),
                    'amount': f"${total_amount:.2f}",  # 显示总金额
                    'quantity': quantity,
                    'period': f"{quantity} {'month' if record.plan_type == 'one_time' else 'year'}{'s' if quantity > 1 else ''}"
                })

            serializer = SubscriptionHistorySerializer(history_data, many=True)
            return Response(serializer.data)
        except Exception as e:
            print(f"Error getting subscription history: {e}")
            print(f"Error details: {traceback.format_exc()}")
            return Response(
                {'error': 'Failed to fetch subscription history'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def get_status_display(self, status):
        """获取状态的显示文本"""
        status_map = {
            'active': 'active',
            'expired': 'expired',
            'cancelled': 'cancelled'
        }
        return status_map.get(status, status)

    def get_plan_type_display(self, plan_type):
        """获取计划类型的显示文本"""
        plan_map = {
            'one_time': 'One-time Payment',
            'recurring': 'Monthly Recurring',
            'free': 'Free Plan'
        }
        return plan_map.get(plan_type, plan_type)

class PaddleWebhookView(APIView):
    def verify_webhook_signature(self, request):
        try:
            # 获取原始请求体
            raw_body = request.body.decode('utf-8')
            
            # 获取 Paddle 发送的签名
            signature_header = request.headers.get('Paddle-Signature', '')
            if not signature_header:
                print("未找到 Paddle-Signature 请求头")
                return False
            
            # 解析签名头
            signature_parts = dict(part.split('=') for part in signature_header.split(';'))
            if 'ts' not in signature_parts or 'h1' not in signature_parts:
                print("签名格式无效")
                return False
            
            timestamp = signature_parts['ts']
            received_signature = signature_parts['h1']
            
            # 获取 webhook secret
            webhook_secret = settings.PADDLE_WEBHOOK_SECRET
            if not webhook_secret:
                print("未配置 PADDLE_WEBHOOK_SECRET")
                return False
            
            # 创建签名字符串
            signing_string = f"{timestamp}:{raw_body}"
            
            # 创建 HMAC
            hmac_obj = hmac.new(
                webhook_secret.encode('utf-8'),
                signing_string.encode('utf-8'),
                hashlib.sha256
            )
            
            calculated_signature = hmac_obj.hexdigest()
            
            # 比较签名
            is_valid = hmac.compare_digest(calculated_signature, received_signature)
            print(f"签名验证结果: {'成功' if is_valid else '失败'}")
            print(f"计算的签名: {calculated_signature}")
            print(f"收到的签名: {received_signature}")
            
            return is_valid
            
        except Exception as e:
            print(f"验证签名时出错: {str(e)}")
            return False

    def post(self, request):
        try:
            # 验证 webhook 签名
            if not self.verify_webhook_signature(request):
                print("Webhook 签名验证失败")
                return Response(
                    {'error': 'Invalid webhook signature'},
                    status=status.HTTP_401_UNAUTHORIZED
                )

            # 解析事件数据
            event_data = json.loads(request.body)
            event_type = event_data.get('event_type')
            event_id = event_data.get('event_id')
            print(f"收到 Paddle Webhook 事件: {event_type}")

            # 检查事件是否已处理过
            existing_event = PaddleWebhookEvent.objects(event_id=event_id).first()
            if existing_event:
                print(f"事件已处理过: {event_id}")
                return Response({'status': 'success'})

            # 存储 webhook 事件
            try:
                webhook_event = PaddleWebhookEvent(
                    event_type=event_type,
                    event_id=event_id,
                    occurred_at=datetime.fromisoformat(event_data.get('occurred_at')),
                    data=json.dumps(event_data)
                )
                webhook_event.save()
                print(f"Webhook 事件已保存: {webhook_event.id}")
            except Exception as e:
                print(f"保存 webhook 事件时出错: {str(e)}")
                # 继续处理事件，即使保存失败

            # 根据事件类型处理
            success = False
            if event_type == 'subscription.created':
                success = self.handle_subscription_created(event_data)
            elif event_type == 'subscription.updated':
                success = self.handle_subscription_updated(event_data)
            elif event_type == 'subscription.canceled':
                success = self.handle_subscription_canceled(event_data)
            elif event_type == 'transaction.completed':
                success = self.handle_transaction_completed(event_data)
            else:
                print(f"未处理的事件类型: {event_type}")
                success = True  # 不处理的事件也视为成功

            # 更新事件处理状态（如果保存成功）
            if 'webhook_event' in locals():
                webhook_event.processed = success
                webhook_event.processed_at = datetime.utcnow()
                try:
                    webhook_event.save()
                    print(f"Webhook 事件处理{'成功' if success else '失败'}")
                except Exception as e:
                    print(f"更新 webhook 事件状态时出错: {str(e)}")

            if not success:
                return Response(
                    {'error': 'Failed to process webhook event'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

            return Response({'status': 'success'})
            
        except json.JSONDecodeError:
            print("无效的 JSON 数据")
            return Response(
                {'error': 'Invalid JSON data'},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            print(f"处理 webhook 时出错: {str(e)}")
            print(f"错误详情: {traceback.format_exc()}")
            return Response(
                {'error': 'Failed to process webhook'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def handle_subscription_created(self, event_data):
        data = event_data.get('data', {})
        subscription_id = data.get('subscription_id')
        customer_id = data.get('customer_id')
        
        try:
            print(f"处理新订阅创建: subscription_id={subscription_id}, customer_id={customer_id}")
            
            # 查找用户
            user = User.objects.get(paddle_customer_id=customer_id)
            
            # 检查是否已存在活跃订阅
            existing_subscription = Subscription.objects(user=user, status='active').first()
            if existing_subscription:
                existing_subscription.status = 'expired'
                existing_subscription.updated_at = datetime.utcnow()
                existing_subscription.save()
                print(f"已将用户现有订阅标记为过期: {existing_subscription.id}")
            
            # 确定计划类型
            price_id = data.get('price_id', '')
            plan_type = 'one_time' if 'monthly' in price_id else 'recurring'
            
            # 安全地获取并转换日期时间字符串
            try:
                current_period_start = datetime.fromisoformat(data.get('current_period_start')) if isinstance(data.get('current_period_start'), str) else datetime.utcnow()
                current_period_end = datetime.fromisoformat(data.get('current_period_end')) if isinstance(data.get('current_period_end'), str) else (datetime.utcnow() + timedelta(days=30))
            except (ValueError, TypeError):
                print(f"日期格式转换错误，使用当前时间")
                current_period_start = datetime.utcnow()
                current_period_end = current_period_start + timedelta(days=30)
            
            # 创建新订阅
            subscription = Subscription(
                user=user,
                paddle_subscription_id=subscription_id,
                plan_type=plan_type,
                status='active',
                current_period_start=current_period_start,
                current_period_end=current_period_end,
                price_id=data.get('price_id'),
                amount=float(data.get('unit_price', 0)),
                currency=data.get('currency', 'USD')
            )
            subscription.save()
            print(f"新订阅创建成功: {subscription.id}")

            # 创建订阅历史记录
            history = SubscriptionHistory(
                user=user,
                subscription=subscription,
                action='created',
                plan_type=plan_type,
                amount=subscription.amount,
                currency=subscription.currency
            )
            history.save()
            print(f"订阅历史记录创建成功: {history.id}")

            # 创建订阅后更新用户状态
            user = User.objects.get(paddle_customer_id=customer_id)
            subscription.save()
            
            # 更新用户的订阅状态
            user.is_premium = True
            user.save()
            
            return True

        except User.DoesNotExist:
            print(f"找不到对应的用户: customer_id={customer_id}")
            return False
        except Exception as e:
            print(f"处理订阅创建时出错: {str(e)}")
            print(f"错误详情: {traceback.format_exc()}")
            return False

    def handle_subscription_updated(self, event_data):
        data = event_data.get('data', {})
        subscription_id = data.get('subscription_id')
        
        try:
            print(f"处理订阅更新: subscription_id={subscription_id}")
            
            subscription = Subscription.objects.get(paddle_subscription_id=subscription_id)
            
            # 更新订阅信息
            subscription.current_period_start = datetime.fromisoformat(data.get('current_period_start'))
            subscription.current_period_end = datetime.fromisoformat(data.get('current_period_end'))
            subscription.status = data.get('status', subscription.status)
            subscription.updated_at = datetime.utcnow()
            
            # 如果价格有变化，更新价格信息
            if 'unit_price' in data:
                subscription.amount = float(data.get('unit_price'))
            if 'currency' in data:
                subscription.currency = data.get('currency')
                
            subscription.save()
            print(f"订阅更新成功: {subscription.id}")

            # 创建续订历史记录
            if data.get('status') == 'active':
                history = SubscriptionHistory(
                    user=subscription.user,
                    subscription=subscription,
                    action='renewed',
                    plan_type=subscription.plan_type,
                    amount=subscription.amount,
                    currency=subscription.currency
                )
                history.save()
                print(f"续订历史记录创建成功: {history.id}")

            return True

        except Subscription.DoesNotExist:
            print(f"找不到对应的订阅: subscription_id={subscription_id}")
            return False
        except Exception as e:
            print(f"处理订阅更新时出错: {str(e)}")
            return False

    def handle_subscription_canceled(self, event_data):
        data = event_data.get('data', {})
        subscription_id = data.get('subscription_id')
        
        try:
            print(f"处理订阅取消: subscription_id={subscription_id}")
            
            subscription = Subscription.objects.get(paddle_subscription_id=subscription_id)
            
            # 更新订阅状态
            subscription.status = 'cancelled'
            subscription.cancel_at_period_end = True
            subscription.updated_at = datetime.utcnow()
            subscription.save()
            print(f"订阅已标记为取消: {subscription.id}")

            # 创建取消历史记录
            history = SubscriptionHistory(
                user=subscription.user,
                subscription=subscription,
                action='cancelled',
                plan_type=subscription.plan_type,
                amount=subscription.amount,
                currency=subscription.currency
            )
            history.save()
            print(f"取消历史记录创建成功: {history.id}")

            return True

        except Subscription.DoesNotExist:
            print(f"找不到对应的订阅: subscription_id={subscription_id}")
            return False
        except Exception as e:
            print(f"处理订阅取消时出错: {str(e)}")
            return False

    def handle_transaction_completed(self, event_data):
        try:
            print("开始处理交易完成事件...")
            print(f"事件数据: {json.dumps(event_data, indent=2)}")
            
            data = event_data.get('data', {})
            items = data.get('items', [])
            if not items:
                print("没有找到订单项")
                return False

            # 获取第一个订单项
            item = items[0]
            price_id = item.get('price', {}).get('id')
            quantity = item.get('quantity', 1)
            print(f"价格ID: {price_id}, 数量: {quantity}")
            if not price_id:
                print("没有找到价格ID")
                return False

            # 获取客户信息和自定义数据
            customer_id = data.get('customer_id')
            custom_data = data.get('custom_data', {})
            user_id = custom_data.get('userId')
            plan_type = custom_data.get('plan')
            
            print(f"客户ID: {customer_id}")
            print(f"用户ID: {user_id}")
            print(f"订阅计划类型: {plan_type}")
            print(f"购买数量: {quantity}")

            if not customer_id or not user_id:
                print("缺少客户ID或用户ID")
                return False

            # 查找用户
            user = User.objects.get(id=user_id)
            print(f"找到用户: {user.email}")
            
            # 修改这部分：更新 paddle_customer_id，但不阻止订阅流程
            if not user.paddle_customer_id:
                try:
                    user.paddle_customer_id = customer_id
                    user.save()
                    print(f"已更新用户的 Paddle customer ID: {customer_id}")
                except NotUniqueError:
                    # 如果保存失败，记录日志但继续处理
                    print(f"注意：用户 {user.email} 使用了已存在的 customer_id: {customer_id}")
                    # 不影响后续订阅流程

            # 检查是否已存在活跃订阅
            existing_subscription = Subscription.objects(user=user, status='active').first()
            if existing_subscription:
                print(f"发现现有活跃订阅: {existing_subscription.id}")
                existing_subscription.status = 'expired'
                existing_subscription.updated_at = datetime.utcnow()
                existing_subscription.save()
                print(f"已将用户现有订阅标记为过期: {existing_subscription.id}")

            # 创建新订阅
            base_period_days = 30 if plan_type == 'one_time' else 30
            period_days = base_period_days * quantity
            current_period_start = datetime.utcnow()
            current_period_end = current_period_start + timedelta(days=period_days)
            
            print(f"创建新订阅: plan_type={plan_type}, period_days={period_days}, quantity={quantity}")
            print(f"订阅期间: {current_period_start} 到 {current_period_end}")

            # 获取价格信息
            price_details = item.get('price', {})
            unit_price = float(price_details.get('unit_price', {}).get('amount', 0)) / 100
            currency = price_details.get('unit_price', {}).get('currency_code', 'USD')

            subscription = Subscription(
                user=user,
                paddle_subscription_id=data.get('id'),
                plan_type=plan_type,
                status='active',
                current_period_start=current_period_start,
                current_period_end=current_period_end,
                price_id=price_id,
                amount=unit_price,
                currency=currency,
                quantity=quantity
            )
            subscription.save()
            print(f"新订阅创建成功: {subscription.id}")

            # 创建订阅历史记录
            history = SubscriptionHistory(
                user=user,
                subscription=subscription,
                action='created',
                plan_type=plan_type,
                amount=unit_price,
                currency=currency,
                quantity=quantity
            )
            history.save()
            print(f"订阅历史记录创建成功: {history.id}")

            return True

        except User.DoesNotExist:
            print(f"找不到对应的用户: user_id={user_id}")
            return False
        except Exception as e:
            print(f"处理交易完成时出错: {str(e)}")
            print(f"错误详情: {traceback.format_exc()}")
            return False

class CancelSubscriptionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            print(f"处理取消订阅请求: 用户={request.user.email}")
            subscription = Subscription.objects(user=request.user, status='active').first()
            if not subscription:
                print("未找到活跃订阅")
                return Response(
                    {'error': 'No active subscription found'},
                    status=status.HTTP_404_NOT_FOUND
                )

            print(f"找到活跃订阅: {subscription.id}, 类型={subscription.plan_type}")
            
            # 检查是否已经有取消记录，避免重复
            existing_cancel_history = SubscriptionHistory.objects(
                user=request.user,
                subscription=subscription,
                action='cancelled'
            ).first()
            
            if existing_cancel_history:
                print(f"已存在取消记录，跳过创建新记录: {existing_cancel_history.id}")
            else:
                # 创建历史记录
                history = SubscriptionHistory(
                    user=request.user,
                    subscription=subscription,
                    action='cancelled',
                    plan_type=subscription.plan_type,
                    amount=subscription.amount,
                    currency=subscription.currency,
                    quantity=subscription.quantity if hasattr(subscription, 'quantity') else 1
                )
                history.save()
                print(f"已创建取消订阅历史记录: {history.id}")
            
            # 对于 Paddle 订阅，需要调用 API 取消
            if subscription.plan_type == 'recurring' and subscription.paddle_subscription_id:
                # TODO: 实现 Paddle API 调用取消订阅
                print(f"需要调用 Paddle API 取消订阅: {subscription.paddle_subscription_id}")
                # 这里应该添加 Paddle API 调用
                pass
            
            # 更新订阅状态
            subscription.status = 'cancelled'
            subscription.cancel_at_period_end = True
            subscription.updated_at = datetime.utcnow()
            subscription.save()
            print(f"订阅已标记为已取消: {subscription.id}")

            return Response({'status': 'success'})
        except Exception as e:
            print(f"取消订阅时出错: {e}")
            print(f"错误详情: {traceback.format_exc()}")
            return Response(
                {'error': 'Failed to cancel subscription'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )