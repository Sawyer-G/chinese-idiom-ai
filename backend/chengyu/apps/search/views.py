from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.permissions import BasePermission
from apps.idioms.models import Idiom
from apps.idioms.serializers import IdiomSerializer
from apps.subscription.models import Subscription
from mongoengine.queryset.visitor import Q
from django.core.cache import cache
from django.conf import settings
import hashlib
import logging
from datetime import datetime, timedelta
import base64  # 添加base64导入
import json
import openai
from openai import OpenAI
import os
from apps.idioms.views import IdiomViewSet  # 导入IdiomViewSet以访问任务管理功能

# 配置日志
logger = logging.getLogger(__name__)

class HasSearchPermission(BasePermission):
    """
    自定义权限类，检查用户是否有搜索权限：
    1. 订阅用户或未过期用户：无限制
    2. 未订阅用户：每天5次限制
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
            
        # 查找用户的订阅
        subscription = Subscription.objects(
            user=request.user,
            current_period_end__gt=datetime.utcnow()  # 订阅期限未过
        ).first()
        
        # 如果是活跃订阅或未过期的已取消订阅用户，直接允许
        if subscription and (subscription.status == 'active' or 
                           (subscription.status == 'cancelled' and not subscription.current_period_end < datetime.utcnow())):
            return True
            
        # 对于未订阅用户，检查每日搜索次数限制
        cache_key = f"search_count_{request.user.id}_{datetime.now().strftime('%Y%m%d')}"
        daily_count = cache.get(cache_key, 0)
        
        # 如果是搜索请求（POST方法），增加计数
        if request.method == 'POST':
            if daily_count >= 5:  # 超过每日限制
                return False
                
        return True

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)

@api_view(['GET'])
def check_database(request):
    """检查数据库状态"""
    try:
        total_idioms = Idiom.objects.count()
        sample_idioms = Idiom.objects[:5]  # 获取前5条记录
        
        return Response({
            'status': 'success',
            'total_idioms': total_idioms,
            'sample_idioms': IdiomSerializer(sample_idioms, many=True).data
        })
    except Exception as e:
        logger.error(f"检查数据库状态时出错: {str(e)}", exc_info=True)
        return Response({
            'status': 'error',
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# Create your views here.

class SearchView(APIView):
    permission_classes = [HasSearchPermission]
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        try:
            api_key = os.getenv('DEEPSEEK_API_KEY')
            base_url = os.getenv('DEEPSEEK_BASE_URL')
            
            if not api_key:
                raise ValueError("DEEPSEEK_API_KEY not found in environment variables")
            if not base_url:
                raise ValueError("DEEPSEEK_BASE_URL not found in environment variables")
                
            logger.info(f"初始化 DeepSeek 客户端: base_url={base_url}")
            self.client = OpenAI(
                api_key=api_key,
                base_url=base_url,
                default_headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}"
                }
            )
        except Exception as e:
            logger.error(f"初始化失败: {str(e)}", exc_info=True)
            raise

    def get_remaining_searches(self, user):
        """获取用户剩余的搜索次数"""
        # 检查是否是订阅用户
        subscription = Subscription.objects(
            user=user,
            current_period_end__gt=datetime.utcnow()
        ).first()
        
        if subscription and (subscription.status == 'active' or 
                           (subscription.status == 'cancelled' and not subscription.current_period_end < datetime.utcnow())):
            return -1  # -1 表示无限制
            
        # 获取今日已使用的搜索次数
        cache_key = f"search_count_{user.id}_{datetime.now().strftime('%Y%m%d')}"
        daily_count = cache.get(cache_key, 0)
        
        return max(0, 5 - daily_count)  # 返回剩余次数

    def get_or_create_task_id(self, word: str) -> str:
        """获取或创建task_id，使用缓存避免重复生成"""
        cache_key = f"task_id_{word}"
        task_id = cache.get(cache_key)
        
        if not task_id:
            # 使用IdiomViewSet的方法生成task_id
            from apps.idioms.views import IdiomViewSet
            task_id = IdiomViewSet.generate_task_id(word)
            # 缓存task_id，设置24小时过期时间
            cache.set(cache_key, task_id, 86400)  # 24小时 = 86400秒
            logger.info(f"生成并缓存新的task_id: {task_id}")
            
            # 初始化任务状态
            IdiomViewSet.set_task(task_id, {
                'cancelled': False,
                'progress': 0,
                'status': 'in_progress',
                'idiom_word': word
            })
        else:
            logger.info(f"使用缓存的task_id: {task_id}")
            
        return task_id
    
    def _get_related_idioms_from_english(self, query: str) -> list:
        """使用AI获取与英文查询相关的成语推荐"""
        try:
            system_prompt = """You are a Chinese idiom expert. When given an English query, suggest up to 3 
            relevant four-character Chinese idioms that best match the meaning or concept. 
            You must respond in valid JSON format only. Keep explanations concise and practical.
            Do not include any explanatory text outside the JSON structure."""

            user_prompt = f"""Find Chinese idioms related to: "{query}"
            Return in this format:
            {{
                "suggestions": [
                    {{
                        "idiom": "四字成语",
                        "pinyin": "pinyin with tone numbers",
                        "meaning": "brief English explanation (max 10 words)",
                        "relevance": "why this idiom matches the query (max 15 words)"
                    }}
                ]
            }}
            
            Requirements:
            1. Must be exactly 4 Chinese characters
            2. Provide accurate pinyin with tone numbers
            3. Keep explanations brief and clear
            4. Focus on commonly used idioms
            5. Ensure relevance explanation is practical
            
            Limit to 3 most relevant idioms."""

            messages = [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ]

            # 调用API
            response = self.client.chat.completions.create(
                model="deepseek-ai/DeepSeek-V2.5",
                messages=messages,
                temperature=0.7,
                max_tokens=500,
                top_p=0.7,
                frequency_penalty=0.5,
                stream=False,
                response_format={"type": "json_object"}
            )

            # 处理响应
            if not response.choices or not response.choices[0].message:
                logger.error("API返回的响应格式无效")
                return []
                
            content = response.choices[0].message.content
            if not content or not content.strip():
                logger.error("API返回的内容为空")
                return []
            
            # 如果content是字符串，尝试解析JSON
            try:
                if isinstance(content, str):
                    result = json.loads(content)
                else:
                    result = content
                
                suggestions = result.get('suggestions', [])
                logger.info(f"成功获取AI推荐成语: {len(suggestions)} 条")
                return suggestions
                
            except json.JSONDecodeError as e:
                logger.error(f"解析AI响应JSON失败: {str(e)}")
                return []
            
        except Exception as e:
            logger.error(f"AI推荐成语失败: {str(e)}")
            return []

    def post(self, request):
        query = request.data.get('query', '')
        page = int(request.data.get('page', 1))
        page_size = int(request.data.get('pageSize', 10))
        search_type = request.data.get('type', 'all')

        if not query:
            return Response({'error': '搜索关键词不能为空 / Search query is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 检查是否是英文查询
            is_english_query = all(ord(c) < 128 for c in query.replace(' ', ''))
            ai_suggestions = []
            
            if is_english_query:
                # 获取AI推荐的成语
                logger.info(f"处理英文查询: {query}")
                ai_suggestions = self._get_related_idioms_from_english(query)
                
                if not ai_suggestions:
                    logger.warning("未获取到AI推荐成语")
                    return Response({
                        'data': [],
                        'total': 0,
                        'page': page,
                        'pageSize': page_size,
                        'is_english_query': True,
                        'remaining_searches': self.get_remaining_searches(request.user),
                        'has_subscription': self.get_remaining_searches(request.user) == -1
                    })
                
                # 从数据库中查找这些成语
                suggested_idioms = []
                for suggestion in ai_suggestions:
                    idiom = Idiom.objects(word=suggestion['idiom']).first()
                    if idiom:
                        # 为每个成语生成task_id
                        task_id = self.get_or_create_task_id(idiom.word)
                        idiom.task_id = task_id
                        # 添加AI提供的相关性说明
                        idiom.relevance = suggestion['relevance']
                        suggested_idioms.append(idiom)

                # 合并结果
                all_matches = suggested_idioms
                
            else:
                # 原有的中文搜索逻辑
                # 首先查找精确匹配的成语
                exact_matches = []
                is_first_search = False
                
                if search_type in ['all', 'word']:
                    exact_match = Idiom.objects(word=query).first()
                    if exact_match:
                        # 检查是否存在详细分析记录
                        from apps.idioms.models import IdiomAnalysis
                        idiom_analysis = IdiomAnalysis.objects(idiom=exact_match).first()
                        is_first_search = not idiom_analysis
                        # 获取或创建task_id
                        task_id = self.get_or_create_task_id(exact_match.word)
                        exact_match.task_id = task_id
                        exact_matches = [exact_match]

                # 构建模糊查询条件
                if search_type == 'word':
                    q = Q(word__icontains=query)
                elif search_type == 'pinyin':
                    q = Q(pinyin__icontains=query)
                elif search_type == 'explanation':
                    q = Q(explanation__icontains=query)
                else:
                    q = Q(word__icontains=query) | \
                        Q(pinyin__icontains=query) | \
                        Q(explanation__icontains=query) | \
                        Q(example__icontains=query) | \
                        Q(source__icontains=query)

                # 获取模糊匹配的结果
                if exact_matches:
                    fuzzy_matches = list(Idiom.objects(q & Q(word__ne=query)))
                else:
                    fuzzy_matches = list(Idiom.objects(q))
                    # 为模糊匹配结果生成task_id
                    for match in fuzzy_matches:
                        match.task_id = self.get_or_create_task_id(match.word)

                # 合并结果
                all_matches = exact_matches + fuzzy_matches

            # 获取剩余搜索次数
            remaining_searches = self.get_remaining_searches(request.user)

            # 序列化结果
            serializer = IdiomSerializer(all_matches, many=True)
            result_data = serializer.data

            # 如果是英文搜索，添加相关性说明
            if is_english_query:
                for item in result_data:
                    matching_suggestion = next(
                        (s for s in ai_suggestions if s['idiom'] == item['word']), 
                        None
                    )
                    if matching_suggestion:
                        item['relevance'] = matching_suggestion['relevance']

            result = {
                'data': result_data,
                'total': len(all_matches),
                'page': page,
                'pageSize': page_size,
                'is_english_query': is_english_query,
                'remaining_searches': remaining_searches,
                'has_subscription': remaining_searches == -1
            }

            return Response(result)

        except Exception as e:
            logger.error(f"搜索出错: {str(e)}", exc_info=True)
            return Response(
                {'error': f'搜索出错 / Search failed: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def increment_search_count(self, user):
        """增加用户的搜索计数"""
        cache_key = f"search_count_{user.id}_{datetime.now().strftime('%Y%m%d')}"
        try:
            # 使用原子操作增加计数
            count = cache.get(cache_key, 0)
            cache.set(cache_key, count + 1, timeout=86400)  # 24小时过期
            return count + 1
        except Exception as e:
            logger.error(f"增加搜索计数失败: {str(e)}", exc_info=True)
            return 0

class RecordIdiomViewView(APIView):
    """
    记录成语查看次数的视图
    """
    permission_classes = [HasSearchPermission]

    def post(self, request):
        word = request.data.get('word')
        task_id = request.headers.get('X-Task-ID')  # 从header中获取task_id
        
        if not word:
            return Response({'error': '成语不能为空 / Idiom is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 验证task_id
            cache_key = f"task_id_{word}"
            cached_task_id = cache.get(cache_key)
            
            if not task_id or (cached_task_id and task_id != cached_task_id):
                logger.warning(f"无效的task_id: {task_id}, 缓存的task_id: {cached_task_id}")
                return Response({
                    'error': '无效的请求 / Invalid request',
                    'word': word
                }, status=status.HTTP_400_BAD_REQUEST)

            # 检查用户订阅状态
            subscription = Subscription.objects(
                user=request.user,
                current_period_end__gt=datetime.utcnow()
            ).first()

            # 如果不是订阅用户，增加使用次数计数
            if not subscription or (subscription.status != 'active' and 
                                  not (subscription.status == 'cancelled' and 
                                       subscription.current_period_end > datetime.utcnow())):
                cache_key = f"search_count_{request.user.id}_{datetime.now().strftime('%Y%m%d')}"
                daily_count = cache.get(cache_key, 0)
                
                if daily_count >= 5:
                    return Response({
                        'error': '今日免费使用次数已用完',
                        'remaining_searches': 0
                    }, status=status.HTTP_403_FORBIDDEN)
                    
                # 增加使用次数
                cache.set(cache_key, daily_count + 1, 86400)  # 24小时过期
                
                remaining_searches = max(0, 5 - (daily_count + 1))
            else:
                remaining_searches = -1  # 订阅用户无限制

            return Response({
                'status': 'success',
                'remaining_searches': remaining_searches,
                'has_subscription': remaining_searches == -1
            })

        except Exception as e:
            logger.error(f"记录成语查看次数时出错: {str(e)}", exc_info=True)
            return Response(
                {'error': f'记录成语查看次数失败: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class CancelSearchView(APIView):
    """
    取消正在进行的搜索/生成任务
    """
    def post(self, request, task_id):
        try:
            logger.info(f"正在取消搜索任务: {task_id}")
            
            # 使用IdiomViewSet的类方法访问任务管理功能
            task_info = IdiomViewSet.get_task(task_id)
            
            if task_info:
                # 标记任务为已取消
                IdiomViewSet.update_task(task_id, cancelled=True)
                # 从任务列表中移除
                IdiomViewSet.remove_task(task_id)
                
                logger.info(f"搜索任务已成功取消: {task_id}")
                return Response({
                    'status': 'success',
                    'message': 'Search task cancelled successfully'
                })
            else:
                logger.warning(f"未找到要取消的搜索任务: {task_id}")
                return Response({
                    'status': 'not_found',
                    'message': 'Task not found or already completed'
                }, status=status.HTTP_404_NOT_FOUND)
                
        except Exception as e:
            logger.error(f"取消搜索任务时出错: {str(e)}")
            return Response({
                'status': 'error',
                'message': f'Failed to cancel search task: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
