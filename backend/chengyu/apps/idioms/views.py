import json
from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view
from rest_framework.response import Response
from django.conf import settings
import os
from .models import Idiom, IdiomAnalysis, DailyIdiom
from .serializers import IdiomSerializer
import logging
from openai import OpenAI, APIError, RateLimitError
from dotenv import load_dotenv
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from datetime import datetime, timedelta
import asyncio
import threading
from concurrent.futures import ThreadPoolExecutor, TimeoutError
import random
import signal
from functools import wraps
from urllib.parse import unquote
import openai
import time
import base64
from django.core.cache import cache

# 加载环境变量
load_dotenv()

logger = logging.getLogger(__name__)

class TimeoutException(Exception):
    pass

def timeout(seconds):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            result = []
            error = []
            completed = threading.Event()

            def target():
                try:
                    result.append(func(*args, **kwargs))
                except Exception as e:
                    error.append(e)
                finally:
                    completed.set()

            thread = threading.Thread(target=target)
            thread.daemon = True
            thread.start()

            if not completed.wait(seconds):
                raise TimeoutException(f"操作超时（{seconds}秒）")

            if error:
                raise error[0]

            return result[0]
        return wrapper
    return decorator

@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=4, max=10),
    retry=retry_if_exception_type((APIError, RateLimitError, ValueError))
)
def call_ai_api(client, messages, idiom=None, temperature=0.7, timeout=None, task_id=None, tasks=None):
    """调用 AI API 的包装函数，包含超时控制和重试机制"""
    try:
        logger.info("正在调用 DeepSeek API...")
        
        # 在调用API前检查任务是否已被取消
        if task_id and tasks and task_id in tasks:
            if tasks[task_id].get('cancelled'):
                logger.info(f"任务 {task_id} 在API调用前已被取消")
                raise TimeoutException("任务已被用户取消")

        # 设置超时时间
        if timeout is None:
            timeout = 90  # 增加超时时间到90秒

        client.timeout = float(timeout)

        # 添加网络状态检查
        try:
            import requests
            health_check_url = f"{client.base_url}/chat/completions"
            response = requests.head(health_check_url, timeout=5, 
                headers={
                    "Authorization": f"Bearer {os.getenv('DEEPSEEK_API_KEY')}",
                    "Content-Type": "application/json"
                })
            if response.status_code >= 500:
                logger.warning(f"API服务器响应异常: {response.status_code}")
        except requests.exceptions.RequestException as e:
            logger.warning(f"API服务器连接检查失败（这可能是正常的）: {str(e)}")
        except Exception as e:
            logger.warning(f"API服务器状态检查出错（这不影响正常使用）: {str(e)}")

        # 检查任务状态的回调函数
        def callback():
            # 再次检查任务是否已被取消
            if task_id and tasks and task_id in tasks:
                if tasks[task_id].get('cancelled'):
                    logger.info(f"任务 {task_id} 在API调用过程中被取消")
                    raise TimeoutException("任务已被用户取消")

        # 设置回调函数，每5秒检查一次任务状态
        callback_timer = None
        if task_id and tasks:
            import threading
            def check_cancelled():
                callback()
                # 设置下一次检查
                nonlocal callback_timer
                callback_timer = threading.Timer(5.0, check_cancelled)
                callback_timer.daemon = True
                callback_timer.start()
            
            # 启动第一次检查
            check_cancelled()

        try:
            # 调用API
            response = client.chat.completions.create(
                model="deepseek-ai/DeepSeek-V2.5",
                messages=messages,
                temperature=temperature
            )
            
            # 停止回调定时器
            if callback_timer:
                callback_timer.cancel()
                
            # 最后一次检查任务是否已被取消
            if task_id and tasks and task_id in tasks:
                if tasks[task_id].get('cancelled'):
                    logger.info(f"任务 {task_id} 在API调用完成后被发现已取消")
                    raise TimeoutException("任务已被用户取消")
                
            # 处理响应
            if response.choices and response.choices[0].message:
                content = response.choices[0].message.content
                try:
                    # 检查内容是否包含markdown格式的JSON代码块
                    if content.strip().startswith("```json") and "```" in content:
                        # 提取JSON部分
                        json_content = content.split("```json")[1].split("```")[0].strip()
                        result = json.loads(json_content)
                    else:
                        # 尝试直接解析
                        result = json.loads(content)
                    return result
                except json.JSONDecodeError:
                    # 如果不是有效的JSON，返回原始内容
                    logger.warning(f"API返回的内容不是有效的JSON: {content[:100]}...")
                    return content
            else:
                logger.error("API返回的响应没有内容")
                raise ValueError("API返回的响应没有内容")
        finally:
            # 确保回调定时器被取消
            if callback_timer:
                callback_timer.cancel()
                
    except TimeoutException as e:
        # 使用 info 级别记录用户取消的情况
        if "任务已被用户取消" in str(e):
            logger.info(f"API调用被用户取消: {str(e)}")
        else:
            logger.error(f"API调用超时: {str(e)}")
        raise
    except Exception as e:
        logger.error(f"调用API时出错: {str(e)}", exc_info=True)
        raise

class IdiomViewSet(viewsets.ModelViewSet):
    serializer_class = IdiomSerializer
    _tasks = {}  # 类级别的任务字典
    _initialized = False  # 类级别的初始化标志

    @classmethod
    def get_task(cls, task_id):
        """获取任务信息"""
        try:
            cache_key = get_task_cache_key(task_id)
            task_info = cache.get(cache_key)
            if not task_info:
                logger.warning(f"未找到任务信息 task_id={task_id}")
            return task_info
        except Exception as e:
            logger.error(f"获取任务信息失败: {str(e)}", exc_info=True)
            return None

    @classmethod
    def set_task(cls, task_id, data):
        """设置任务信息"""
        try:
            cache_key = get_task_cache_key(task_id)
            cache.set(cache_key, data, timeout=settings.TASK_STATUS_TTL)
            logger.info(f"设置任务信息 task_id={task_id}, data={data}")
            return True
        except Exception as e:
            logger.error(f"设置任务信息失败: {str(e)}", exc_info=True)
            return False

    @classmethod
    def update_task(cls, task_id, progress=None, status=None, message=None):
        """更新任务状态"""
        if not task_id:
            return
        
        # 获取当前任务信息
        cache_key = f"task:{task_id}"
        task_info = cache.get(cache_key) or {
            'cancelled': False,
            'progress': 0,
            'status': 'in_progress',
            'idiom_word': ''
        }
        
        # 更新信息
        if progress is not None:
            task_info['progress'] = progress
        if status is not None:
            task_info['status'] = status
        if message is not None:
            task_info['message'] = message
        
        # 保存回缓存
        cache.set(cache_key, task_info, timeout=settings.TASK_STATUS_TTL)
        logger.info(f"更新任务信息 task_id={task_id}, updates={{'progress': {progress}, 'status': '{status}'}}")
        
        # 同时更新内存中的任务状态（兼容旧代码）
        if hasattr(cls, '_tasks') and task_id in cls._tasks:
            if progress is not None:
                cls._tasks[task_id]['progress'] = progress
            if status is not None:
                cls._tasks[task_id]['status'] = status

    @classmethod
    def remove_task(cls, task_id):
        """立即删除任务信息"""
        if task_id in cls._tasks:
            del cls._tasks[task_id]
            
    @classmethod
    def generate_task_id(cls, word):
        """生成任务ID"""
        task_id = f"{base64.b64encode(word.encode()).decode()[:20]}_{int(time.time())}"
        
        # 初始化任务状态并存入缓存
        task_info = {
            'cancelled': False,
            'progress': 0,
            'status': 'in_progress',
            'idiom_word': word
        }
        cache_key = f"task:{task_id}"
        cache.set(cache_key, task_info, timeout=settings.TASK_STATUS_TTL)
        
        # 同时更新内存中的任务状态（兼容旧代码）
        if not hasattr(cls, '_tasks'):
            cls._tasks = {}
        cls._tasks[task_id] = task_info
        
        return task_id

    @classmethod
    def initialize_if_needed(cls):
        """确保只初始化一次"""
        if not cls._initialized:
            try:
                if IdiomAnalysis.objects.count() == 0:
                    instance = cls()
                    instance._initialize_sample_data()
                cls._initialized = True
            except Exception as e:
                logger.error(f"初始化失败: {str(e)}", exc_info=True)

    def get_queryset(self):
        # 确保已初始化
        self.__class__.initialize_if_needed()
        return Idiom.objects.all()

    def retrieve(self, request, pk=None):
        """获取成语详细信息"""
        try:
            # 获取task_id
            task_id = request.query_params.get('task_id')
            logger.info(f"从前端接收到task_id: {task_id}")
            
            # 检查任务状态
            task_info = self.get_task(task_id)
            if task_info:
                logger.info(f"获取任务信息 task_id={task_id}, status={task_info.get('status')}, progress={task_info.get('progress')}")
                # 如果任务已被取消，返回取消状态
                if task_info.get('cancelled'):
                    return Response({
                        'cancelled': True,
                        'word': pk
                    })
            
            # 查找成语
            idiom = Idiom.objects(word=pk).first()
            if not idiom:
                return Response({'error': f'未找到成语 / Idiom not found: {pk}'}, status=status.HTTP_404_NOT_FOUND)
            
            # 使用前端传递的task_id
            if task_id:
                logger.info(f"使用前端传递的task_id: {task_id}")
            else:
                # 如果没有task_id，生成一个新的
                task_id = self.generate_task_id(pk)
                logger.info(f"生成新的task_id: {task_id}")
            
            # 无论是否有缓存，都调用_generate_idiom_detail方法
            # 这样可以确保检查和更新usage数据
            result = self._generate_idiom_detail(idiom, task_id)
            
            # 更新任务状态为已完成
            self.update_task(task_id, progress=100, status='completed')
            
            return Response(result)
        except Exception as e:
            logger.error(f"获取成语详细信息时出错: {str(e)}", exc_info=True)
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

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

    def _initialize_sample_data(self):
        """初始化示例成语数据"""
        try:
            # 检查是否已有成语数据
            if Idiom.objects.count() == 0:
                # 创建示例成语
                sample_idioms = [
                    {
                        'word': '守株待兔',
                        'pinyin': 'shǒu zhū dài tù',
                        'explanation': '原指守着树桩等待兔子撞树而死，比喻死守狭隘经验，不知变通。'
                    },
                    {
                        'word': '画蛇添足',
                        'pinyin': 'huà shé tiān zú',
                        'explanation': '比喻做多余的事情，反而把事情弄糟。'
                    }
                ]
                
                for item in sample_idioms:
                    idiom = Idiom(**item)
                    idiom.save()
                    
                    # 创建示例分析
                    now = datetime.utcnow()
                    analysis = IdiomAnalysis(
                        idiom=idiom,
                        characters=[
                            {'char': char, 'pinyin': 'sample', 'meaning': 'sample'} 
                            for char in idiom.word
                        ],
                        story=[{'id': 'story-1', 'content': 'Sample story'}],
                        moral=[{'id': 'moral-1', 'content': 'Sample moral'}],
                        usage=[{
                            'id': f'usage-{i}',
                            'content': f'Sample usage {i}',
                            'example': f'Sample example {i}'
                        } for i in range(1, 4)],
                        comments={
                            'literal': f'Literal meaning of {idiom.word}',
                            'story': 'Sample story comment',
                            'moral': 'Sample moral comment'
                        },
                        created_at=now,
                        updated_at=now
                    )
                    analysis.save()
                logger.info("✓ 示例数据初始化完成")
        except Exception as e:
            logger.error(f"初始化示例数据失败: {str(e)}", exc_info=True)
            raise

    @action(detail=False, methods=['post'])
    def cancel_task(self, request, task_id=None):
        """取消任务"""
        try:
            # 从URL参数或请求体中获取task_id
            if not task_id:
                task_id = request.data.get('task_id')
                
            if not task_id:
                return Response({
                    'success': False,
                    'error': 'task_id is required'
                }, status=status.HTTP_400_BAD_REQUEST)
                
            logger.info(f"尝试取消任务: {task_id}")
            
            # 检查任务是否存在
            if task_id not in self._tasks:
                logger.warning(f"任务不存在: {task_id}")
                return Response({
                    'success': False,
                    'error': 'Task not found'
                }, status=status.HTTP_404_NOT_FOUND)
                
            # 标记任务为已取消，但不移除
            self.update_task(task_id, cancelled=True, status='cancelled')
            logger.info(f"任务已标记为已取消: {task_id}")
            
            return Response({
                'success': True,
                'message': f'Task {task_id} has been cancelled'
            })
        except Exception as e:
            logger.error(f"取消任务时出错: {str(e)}", exc_info=True)
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _generate_idiom_detail(self, idiom, task_id=None):
        """使用AI生成成语的详细信息"""
        try:
            # 如果没有传入task_id，生成一个新的
            if not task_id:
                task_id = self.generate_task_id(idiom.word)
            
            # 初始化任务状态（仅当任务不存在时）
            if task_id not in self._tasks:
                self._tasks[task_id] = {
                    'cancelled': False,
                    'progress': 0,
                    'status': 'in_progress',
                    'idiom_word': idiom.word
                }
                logger.info(f"初始化任务状态: task_id={task_id}, idiom_word={idiom.word}")
            else:
                logger.info(f"使用已存在的任务: task_id={task_id}, idiom_word={idiom.word}")

            # 首先检查缓存
            cached_analysis = IdiomAnalysis.objects(idiom=idiom).first()
            if cached_analysis:
                logger.info(f"找到缓存的成语分析: {idiom.word}, task_id={task_id}")
                
                # 处理usage数据
                try:
                    logger.info(f"开始处理usage数据... task_id={task_id}")
                    
                    # 更新进度到30%表示开始处理
                    logger.info(f"更新进度到30% task_id={task_id}")
                    self.update_task(task_id, progress=30)
                    
                    # 确保现有usage数据的ID唯一性
                    existing_usage = []
                    used_ids = set()
                    for usage in cached_analysis.usage:
                        if usage['id'] not in used_ids:
                            used_ids.add(usage['id'])
                            existing_usage.append(usage)
                    
                    # 更新进度到60%表示正在处理数据
                    logger.info(f"更新进度到60% task_id={task_id}")
                    self.update_task(task_id, progress=60)
                    
                    # 如果现有数据不足10条，生成新的数据
                    if len(existing_usage) < 10:
                        try:
                            logger.info(f"成语 {idiom.word} 的usage数据不足10条，当前有 {len(existing_usage)} 条，开始生成新数据")
                            @timeout(60)
                            def generate_usage_with_timeout():
                                return self._generate_usage(idiom, task_id)
                            
                            usage_data = generate_usage_with_timeout()
                            if usage_data and 'usage' in usage_data:
                                # 为新生成的数据分配唯一ID
                                for i, new_usage in enumerate(usage_data['usage']):
                                    new_id = f"usage-{len(existing_usage) + i + 1}"
                                    new_usage['id'] = new_id
                                    if new_id not in used_ids:
                                        existing_usage.append(new_usage)
                                        used_ids.add(new_id)
                                
                                # 更新缓存中的usage数据
                                cached_analysis.usage = existing_usage
                                cached_analysis.save()
                                logger.info(f"已更新成语 {idiom.word} 的usage数据，现有 {len(existing_usage)} 条")
                            else:
                                logger.warning(f"生成的usage数据无效或为空: {usage_data}")
                        except Exception as e:
                            logger.warning(f"生成新的usage数据失败: {str(e)}")
                    else:
                        logger.info(f"成语 {idiom.word} 的usage数据已足够，当前有 {len(existing_usage)} 条")
                    
                    # 更新进度到90%表示即将完成
                    logger.info(f"更新进度到90% task_id={task_id}")
                    self.update_task(task_id, progress=90)
                    
                    # 随机选择3条不重复的usage数据
                    if len(existing_usage) > 3:
                        selected_usage = random.sample(existing_usage, 3)
                    else:
                        selected_usage = existing_usage
                        
                        # 更新缓存中的usage数据
                        cached_analysis.usage = existing_usage
                        cached_analysis.save()
                        
                    # 更新进度到100%表示完成
                    logger.info(f"更新进度到100% task_id={task_id}")
                    self.update_task(task_id, progress=100, status='completed')
                    
                except Exception as e:
                    logger.error(f"处理usage数据时出错: {str(e)} task_id={task_id}")
                    if cached_analysis.usage:
                        selected_usage = random.sample(
                            cached_analysis.usage, 
                            min(3, len(cached_analysis.usage))
                        )
                    else:
                        selected_usage = []
                    # 即使出错也标记为完成
                    logger.info(f"错误情况下更新进度到100% task_id={task_id}")
                    self.update_task(task_id, progress=100, status='completed')
                    
                result = {
                    "word": idiom.word,
                    "pinyin": idiom.pinyin,
                    "explanation": idiom.explanation,
                    "characters": cached_analysis.characters,
                    "story": cached_analysis.story,
                    "moral": cached_analysis.moral,
                    "usage": selected_usage,
                    "comments": cached_analysis.comments,
                    "task_id": task_id  # 确保返回task_id
                }
                
                logger.info(f"成功生成成语详情: {idiom.word}, task_id={task_id}")
                return result

            # 如果没有缓存，生成新数据
            logger.info(f"未找到缓存，开始生成成语分析: {idiom.word}")
            
            self._tasks[task_id] = {
                'cancelled': False,
                'progress': 0,
                'status': 'in_progress',
                'idiom_word': idiom.word  # 添加成语词，便于通过成语查找任务
            }
            
            try:
                result = self._generate_new_data(idiom, task_id)
                if result:
                    return {
                        "word": idiom.word,
                        "pinyin": idiom.pinyin,
                        "explanation": idiom.explanation,
                        "task_id": task_id,  # 确保返回task_id
                        **result
                    }
            except Exception as e:
                logger.error(f"生成新数据时出错: {str(e)}")
                self.update_task(task_id, status='failed')
            
            return None
            
        except Exception as e:
            logger.error(f"生成成语详细信息时出错: {str(e)}", exc_info=True)
            if task_id:
                # 检查是否是用户取消导致的异常
                if isinstance(e, TimeoutException) and "任务已被用户取消" in str(e):
                    # 使用 info 级别而不是 error 级别记录日志
                    logger.info(f"任务被用户取消: {task_id}")
                    self.update_task(task_id, status='cancelled')
                    # 返回取消状态而不是 None
                    return {
                        "word": idiom.word,
                        "pinyin": idiom.pinyin,
                        "explanation": idiom.explanation,
                        "task_id": task_id,
                        "cancelled": True,
                        "error": "任务已被用户取消"
                    }
                else:
                    self.update_task(task_id, status='failed')
            return None

    def _generate_new_data(self, idiom, task_id):
        """分步生成新的成语分析数据"""
        try:
            # 检查任务状态
            task_info = self.get_task(task_id)
            if not task_info:
                logger.info(f"任务不存在，初始化新任务: {task_id}")
                self.set_task(task_id, {
                    'cancelled': False,
                    'progress': 0,
                    'status': 'in_progress',
                    'temp_data': {}
                })
            elif task_info.get('cancelled'):
                logger.info(f"任务已取消: {task_id}")
                return None

            logger.info(f"开始生成新数据: task_id={task_id}")

            # 步骤1：生成字义分析（0-30%）
            logger.info(f"开始生成字义分析: task_id={task_id}")
            self.update_task(task_id, progress=10)
            
            # 再次检查任务是否已被取消
            task_info = self.get_task(task_id)
            if task_info and task_info.get('cancelled'):
                logger.info(f"任务在生成字义分析前已被取消: {task_id}")
                return None
                
            characters_data = self._generate_characters_analysis(idiom, task_id)
            if not characters_data:
                logger.error(f"字义分析生成失败: task_id={task_id}")
                return None
            self.update_task(task_id, progress=30)
            
            # 再次检查任务是否已被取消
            task_info = self.get_task(task_id)
            if task_info and task_info.get('cancelled'):
                logger.info(f"任务在生成故事和寓意前已被取消: {task_id}")
                return None
                
            # 步骤2：生成故事和寓意（31-60%）
            logger.info(f"开始生成故事和寓意: task_id={task_id}")
            self.update_task(task_id, progress=40)
            
            # 再次检查任务是否已被取消
            task_info = self.get_task(task_id)
            if task_info and task_info.get('cancelled'):
                logger.info(f"任务在生成故事和寓意过程中已被取消: {task_id}")
                return None
                
            story_moral_data = self._generate_story_moral(idiom, task_id)
            if not story_moral_data:
                logger.error(f"故事和寓意生成失败: task_id={task_id}")
                return None
            self.update_task(task_id, progress=60)
            
            # 再次检查任务是否已被取消
            task_info = self.get_task(task_id)
            if task_info and task_info.get('cancelled'):
                logger.info(f"任务在生成使用场景前已被取消: {task_id}")
                return None
                
            # 步骤3：生成使用场景（61-90%）
            logger.info(f"开始生成使用场景: task_id={task_id}")
            self.update_task(task_id, progress=70)
            
            # 再次检查任务是否已被取消
            task_info = self.get_task(task_id)
            if task_info and task_info.get('cancelled'):
                logger.info(f"任务在生成使用场景过程中已被取消: {task_id}")
                return None
                
            usage_data = self._generate_usage(idiom, task_id)
            if not usage_data:
                logger.error(f"使用场景生成失败: task_id={task_id}")
                return None
            self.update_task(task_id, progress=90)

            # 再次检查任务是否已被取消
            task_info = self.get_task(task_id)
            if task_info and task_info.get('cancelled'):
                logger.info(f"任务在合并数据前已被取消: {task_id}")
                return None
                
            # 合并所有数据（91-100%）
            logger.info(f"开始合并数据: task_id={task_id}")
            result = {
                "word": idiom.word,
                "pinyin": idiom.pinyin,
                "explanation": idiom.explanation,
                "characters": characters_data["characters"],
                "story": story_moral_data["story"],
                "moral": story_moral_data["moral"],
                "usage": usage_data["usage"],
                "comments": {
                    "literal": characters_data["literal_comment"],
                    "story": story_moral_data["story_comment"],
                    "moral": story_moral_data["moral_comment"]
                }
            }

            # 再次检查任务是否已被取消
            task_info = self.get_task(task_id)
            if task_info and task_info.get('cancelled'):
                logger.info(f"任务在保存数据前已被取消: {task_id}")
                return None
                
            # 保存到数据库
            logger.info(f"开始保存数据: task_id={task_id}")
            self.update_task(task_id, progress=95)

            try:
                # 先尝试查找现有分析
                existing_analysis = IdiomAnalysis.objects(idiom=idiom).first()
                
                if existing_analysis:
                    # 如果存在，更新现有记录
                    existing_analysis.characters = result['characters']
                    existing_analysis.story = result['story']
                    existing_analysis.moral = result['moral']
                    existing_analysis.usage = result['usage']
                    existing_analysis.comments = result['comments']
                    existing_analysis.updated_at = datetime.utcnow()
                    existing_analysis.save()
                    logger.info(f"✓ 成语分析已更新: {idiom.word}, task_id={task_id}")
                else:
                    # 如果不存在，创建新记录
                    now = datetime.utcnow()
                    analysis = IdiomAnalysis(
                        idiom=idiom,
                        characters=result['characters'],
                        story=result['story'],
                        moral=result['moral'],
                        usage=result['usage'],
                        comments=result['comments'],
                        created_at=now,
                        updated_at=now
                    )
                    analysis.save()
                    logger.info(f"✓ 成语分析已创建: {idiom.word}, task_id={task_id}")
            except Exception as e:
                logger.error(f"保存成语分析时出错: {str(e)}, task_id={task_id}")
                # 即使保存失败，仍然返回生成的数据

            # 完成
            self.update_task(task_id, progress=100, status='completed')
            logger.info(f"数据生成完成: task_id={task_id}")
            return result

        except Exception as e:
            logger.error(f"生成新数据时出错: {str(e)}, task_id={task_id}", exc_info=True)
            self.update_task(task_id, status='failed')
            return None

    def _generate_characters_analysis(self, idiom, task_id):
        """生成字义分析"""
        try:
            system_prompt = """You are a Chinese idiom expert. You must respond in valid JSON format only.
            Keep the literal_comment brief and concise (no more than 10 words).
            Do not include any explanatory text outside the JSON structure."""

            user_prompt = f"""Analyze the characters of the Chinese idiom "{idiom.word}" and provide analysis in the following JSON format:
            {{
                "characters": [
                    {{
                        "char": "{idiom.word[0]}",
                        "pinyin": "pinyin of first char",
                        "meaning": "detailed meaning in English"
                    }},
                    {{
                        "char": "{idiom.word[1]}",
                        "pinyin": "pinyin of second char",
                        "meaning": "detailed meaning in English"
                    }},
                    {{
                        "char": "{idiom.word[2]}",
                        "pinyin": "pinyin of third char",
                        "meaning": "detailed meaning in English"
                    }},
                    {{
                        "char": "{idiom.word[3]}",
                        "pinyin": "pinyin of fourth char",
                        "meaning": "detailed meaning in English"
                    }}
                ],
                "literal_comment": "A single concise sentence explaining the literal meaning"
            }}
            
            Ensure your response is a valid JSON object with exactly these fields and structure."""

            messages = [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ]

            # 更新进度到30%
            self.update_task(task_id, progress=30)

            # 调用API
            result = call_ai_api(self.client, messages, idiom=idiom, task_id=task_id, tasks=self._tasks)
            
            # 验证返回的数据结构
            if not isinstance(result, dict):
                logger.error("API返回的数据格式不正确")
                return None
                
            if 'characters' not in result or 'literal_comment' not in result:
                logger.error("API返回的数据缺少必要字段")
                return None
                
            if not isinstance(result['characters'], list) or len(result['characters']) != 4:
                logger.error("API返回的characters数据结构不正确")
                return None
                
            # 添加基本信息
            result.update({
                'word': idiom.word,
                'pinyin': idiom.pinyin,
                'explanation': idiom.explanation
            })
                
            logger.info(f"成功生成字义分析: {idiom.word}")
            return result

        except Exception as e:
            logger.error(f"生成字义分析时出错: {str(e)}")
            return None

    def _generate_story_moral(self, idiom, task_id):
        """生成故事和寓意"""
        try:
            system_prompt = """You are a Chinese idiom expert. Please provide the story and moral lessons of the idiom in English.
            Keep the story_comment and moral_comment brief and concise (no more than 10 words each).
            You must output valid JSON format."""

            user_prompt = f"""Provide the story and moral lessons for the Chinese idiom "{idiom.word}" in the following JSON format:
            {{
                "story": [
                    {{
                        "id": "story-content-1",
                        "content": "Detailed story content in English (at least 150 words)"
                    }}
                ],
                "moral": [
                    {{
                        "id": "moral-point-1",
                        "content": "First moral point in English"
                    }},
                    {{
                        "id": "moral-point-2",
                        "content": "Second moral point in English"
                    }}
                ],
                "story_comment": "A single concise sentence about the historical context",
                "moral_comment": "A single concise sentence about modern relevance"
            }}"""

            messages = [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ]

            # 更新进度到60%
            self.update_task(task_id, progress=60)

            # 调用API
            result = call_ai_api(self.client, messages, task_id=task_id, tasks=self._tasks)
            
            # 验证返回的数据结构
            if not isinstance(result, dict):
                logger.error("API返回的数据格式不正确")
                return None
                
            if not all(key in result for key in ['story', 'moral', 'story_comment', 'moral_comment']):
                logger.error("API返回的数据缺少必要字段")
                return None
                
            logger.info(f"成功生成故事和寓意: {idiom.word}")
            return result

        except Exception as e:
            logger.error(f"生成故事和寓意时出错: {str(e)}")
            return None

    def _generate_usage(self, idiom, task_id):
        """生成使用场景"""
        try:
            system_prompt = """You are a Chinese idiom expert. You must provide exactly three usage scenarios, 
            each with a corresponding English example sentence. Keep explanations brief and practical.
            You must output valid JSON format with exactly three usage scenarios."""

            user_prompt = f"""Provide exactly three usage scenarios for the Chinese idiom "{idiom.word}" in the following JSON format:
            {{
                "usage": [
                    {{
                        "id": "usage-1",
                        "content": "Brief context where the idiom is used (max 10 words)",
                        "example": "eg: [English sentence] (={idiom.word}): [brief explanation]"
                    }},
                    {{
                        "id": "usage-2",
                        "content": "Brief context where the idiom is used (max 10 words)",
                        "example": "eg: [English sentence] (={idiom.word})"
                    }},
                    {{
                        "id": "usage-3",
                        "content": "Brief context where the idiom is used (max 10 words)",
                        "example": "eg: [English sentence] (={idiom.word}): [brief explanation]"
                    }}
                ]
            }}
            
            Example format:
            {{
                "usage": [
                    {{
                        "id": "usage-1",
                        "content": "Describing passive waiting for success",
                        "example": "eg: If you just wait for opportunities without taking action, you are behaving like someone waiting by a stump for a rabbit (={idiom.word})"
                    }},
                    {{
                        "id": "usage-2",
                        "content": "Warning against relying on luck",
                        "example": "eg: Don't always think you can wait for success to come to you (={idiom.word}): success requires proactive effort and creativity."
                    }},
                    {{
                        "id": "usage-3",
                        "content": "Criticizing outdated business practices",
                        "example": "eg: The market changes rapidly; if a business continues using old methods, it's akin to waiting by a stump for a rabbit (={idiom.word})"
                    }}
                ]
            }}
            
            Ensure each example:
            1. Starts with "eg: " followed by a meaningful English sentence
            2. Includes the Chinese idiom in parentheses with equals sign (=成语)
            3. Optionally follows with a colon and brief explanation
            4. Uses natural English expressions and varied sentence structures
            5. Must provide exactly three different usage scenarios
            """

            messages = [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ]

            # 更新进度到90%
            self.update_task(task_id, progress=90)

            # 调用API
            result = call_ai_api(self.client, messages, task_id=task_id, tasks=self._tasks)
            
            # 验证返回的数据结构
            if not isinstance(result, dict):
                logger.error("API返回的数据格式不正确")
                return None
                
            if 'usage' not in result or not isinstance(result['usage'], list):
                logger.error("API返回的数据缺少usage字段或格式不正确")
                return None

            # 确保只返回3条usage
            if len(result['usage']) > 3:
                result['usage'] = result['usage'][:3]
                
            logger.info(f"成功生成使用场景: {idiom.word}")
            return result

        except Exception as e:
            logger.error(f"生成使用场景时出错: {str(e)}")
            return None

    @action(detail=False, methods=['post'])
    def sync_data(self, request):
        """从JSON文件同步成语数据到MongoDB"""
        try:
            logger.info("开始同步成语数据到MongoDB...")
            
            # 列出目录内容
            logger.info(f"当前目录内容: {os.listdir(settings.BASE_DIR)}")
            logger.info(f"data目录内容: {os.listdir(os.path.join(settings.BASE_DIR, 'data'))}")
            
            # 检查数据文件
            data_file = os.path.join(settings.BASE_DIR, 'data', 'idiom.json')
            logger.info(f"尝试读取数据文件: {data_file}")
            
            if not os.path.exists(data_file):
                logger.error(f"数据文件不存在: {data_file}")
                return Response({
                    'success': False,
                    'error': '数据文件不存在'
                }, status=status.HTTP_404_NOT_FOUND)
                
            # 打印文件大小
            logger.info(f"数据文件大小: {os.path.getsize(data_file)} bytes")
            
            # 清空现有数据
            logger.info("清空现有数据...")
            try:
                delete_result = Idiom.objects.delete()
                logger.info(f"已删除 {delete_result} 条现有数据")
            except Exception as e:
                logger.error(f"清空数据失败: {str(e)}")
                return Response({
                    'success': False,
                    'error': f'清空数据失败: {str(e)}'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            # 读取JSON文件
            logger.info(f"正在读取数据文件: {data_file}")
            try:
                with open(data_file, 'r', encoding='utf-8') as f:
                    idioms = json.load(f)
                    logger.info(f"成功读取 {len(idioms)} 条成语数据")
            except json.JSONDecodeError as e:
                logger.error(f"JSON文件解析失败: {str(e)}")
                return Response({
                    'success': False,
                    'error': f'JSON文件解析失败: {str(e)}'
                }, status=status.HTTP_400_BAD_REQUEST)
            except Exception as e:
                logger.error(f"读取文件失败: {str(e)}")
                return Response({
                    'success': False,
                    'error': f'读取文件失败: {str(e)}'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
            # 批量创建成语记录
            success_count = 0
            error_count = 0
            error_details = []
            
            logger.info("开始导入数据...")
            for item in idioms:
                try:
                    # 获取示例，处理不同的数据格式
                    example = ''
                    if isinstance(item.get('example'), dict):
                        example = item['example'].get('text', '')
                    elif isinstance(item.get('example'), str):
                        example = item['example']
                    
                    # 获取出处，处理不同的数据格式
                    source = ''
                    if isinstance(item.get('source'), dict):
                        source = item['source'].get('text', '')
                    elif isinstance(item.get('source'), str):
                        source = item['source']
                    
                    # 创建成语记录
                    idiom = Idiom(
                        word=item['word'],
                        pinyin=item['pinyin'],
                        explanation=item['explanation'],
                        example=example,
                        source=source,
                        similar=item.get('similar', []),
                        opposite=item.get('opposite', []),
                        categories=item.get('categories', [])
                    )
                    idiom.save()
                    success_count += 1
                    
                    if success_count % 100 == 0:
                        logger.info(f"已成功导入 {success_count} 条数据...")
                    
                except Exception as e:
                    error_count += 1
                    error_detail = f"处理成语 {item.get('word', 'unknown')} 时出错: {str(e)}"
                    error_details.append(error_detail)
                    logger.error(error_detail)
                    continue
            
            # 验证导入结果
            actual_count = Idiom.objects.count()
            logger.info(f"数据导入完成！实际导入: {actual_count}, 成功: {success_count}, 失败: {error_count}")
            
            return Response({
                'success': True,
                'message': f'成功导入 {success_count} 条成语数据，失败 {error_count} 条',
                'total_success': success_count,
                'total_error': error_count,
                'actual_count': actual_count,
                'error_details': error_details[:10] if error_details else []  # 只返回前10条错误详情
            })
            
        except Exception as e:
            logger.error(f"导入成语数据时发生错误: {str(e)}", exc_info=True)
            return Response({
                'success': False,
                'error': f'导入失败: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['post'])
    def search(self, request):
        try:
            query = request.data.get('query', '')
            if not query:
                return Response({
                    'success': False,
                    'message': '请输入搜索内容'
                }, status=status.HTTP_400_BAD_REQUEST)

            # 使用MongoEngine的查询语法
            idioms = Idiom.objects(word__icontains=query)
            if not idioms:
                idioms = Idiom.objects(explanation__icontains=query)

            if not idioms:
                return Response({
                    'success': False,
                    'message': '未找到相关成语'
                }, status=status.HTTP_200_OK)

            # 获取第一个匹配的成语
            idiom = idioms[0]
            
            # 检查是否已有task_id
            existing_task = next(
                (task_id for task_id, info in self._tasks.items() 
                 if info.get('idiom_word') == idiom.word and 
                 info.get('status') == 'in_progress'),
                None
            )
            
            if existing_task:
                task_id = existing_task
                logger.info(f"使用已存在的task_id: {task_id}")
            else:
                # 生成新的task_id
                task_id = self.generate_task_id(idiom.word)
                # 初始化任务状态
                self._tasks[task_id] = {
                    'cancelled': False,
                    'progress': 0,
                    'status': 'in_progress',
                    'idiom_word': idiom.word
                }
                logger.info(f"生成新的task_id: {task_id}")
            
            # 检查是否存在详细分析记录
            from apps.idioms.models import IdiomAnalysis
            idiom_analysis = IdiomAnalysis.objects(idiom=idiom).first()
            is_first_search = not idiom_analysis

            # 构建基本响应数据
            response_data = {
                'success': True,
                'task_id': task_id,
                'data': {
                    'word': idiom.word,
                    'pinyin': idiom.pinyin,
                    'explanation': idiom.explanation,
                    'task_id': task_id,
                    'is_first_search': is_first_search
                }
            }

            # 如果已经有缓存的分析数据，直接返回
            if idiom_analysis:
                response_data['data'].update({
                    'characters': idiom_analysis.characters,
                    'story': idiom_analysis.story,
                    'moral': idiom_analysis.moral,
                    'usage': random.sample(idiom_analysis.usage, min(3, len(idiom_analysis.usage))),
                    'comments': idiom_analysis.comments
                })
                self.update_task(task_id, progress=100, status='completed')
            
            return Response(response_data)

        except Exception as e:
            logger.error(f"搜索出错: {str(e)}", exc_info=True)
            return Response(
                {'error': f'搜索出错: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def clear_cache(self, request):
        """清除AI分析缓存"""
        try:
            count = IdiomAnalysis.objects.delete()
            return Response({
                'success': True,
                'message': f'Successfully cleared {count} cached analyses'
            })
        except Exception as e:
            logger.error(f"清除缓存时出错: {str(e)}", exc_info=True)
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'])
    def daily(self, request):
        """获取每日成语"""
        try:
            today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            
            # 使用get_or_create来避免并发问题
            try:
                daily_idiom = DailyIdiom.objects(date=today).first()
                if not daily_idiom:
                    # 获取所有已分析的成语
                    analyzed_idioms = IdiomAnalysis.objects.all()
                    if not analyzed_idioms:
                        return Response({'error': '没有可用的成语分析数据 / No idiom analysis data available'}, status=status.HTTP_404_NOT_FOUND)
                    
                    # 随机选择一个成语分析
                    random_analysis = random.choice(analyzed_idioms)
                    
                    try:
                        # 使用原子操作创建记录
                        daily_idiom = DailyIdiom(
                            idiom_analysis=random_analysis,
                            date=today,
                            created_at=datetime.utcnow()
                        )
                        daily_idiom.save(force_insert=True)  # 强制插入，如果已存在会抛出异常
                        logger.info(f"已创建新的每日成语: {random_analysis.idiom.word}")
                    except Exception as e:
                        # 如果创建失败，可能是因为并发导致的，重新获取
                        daily_idiom = DailyIdiom.objects(date=today).first()
                        if not daily_idiom:
                            # 如果还是没有，说明是其他错误
                            raise e
            
                # 构建响应数据
                idiom = daily_idiom.idiom_analysis.idiom
                analysis = daily_idiom.idiom_analysis
                
                # 随机选择3条usage
                selected_usage = random.sample(analysis.usage, min(3, len(analysis.usage)))
                
                return Response({
                    "word": idiom.word,
                    "pinyin": idiom.pinyin,
                    "explanation": idiom.explanation,
                    "characters": analysis.characters,
                    "story": analysis.story,
                    "moral": analysis.moral,
                    "usage": selected_usage,
                    "comments": analysis.comments,
                    "date": daily_idiom.date
                })
                
            except Exception as e:
                logger.error(f"获取每日成语时出错: {str(e)}", exc_info=True)
                if "duplicate key error" in str(e).lower():
                    # 如果是重复键错误，重试一次
                    daily_idiom = DailyIdiom.objects(date=today).first()
                    if daily_idiom:
                        return Response({
                            "word": daily_idiom.idiom_analysis.idiom.word,
                            "pinyin": daily_idiom.idiom_analysis.idiom.pinyin,
                            "explanation": daily_idiom.idiom_analysis.idiom.explanation,
                            "characters": daily_idiom.idiom_analysis.characters,
                            "story": daily_idiom.idiom_analysis.story,
                            "moral": daily_idiom.idiom_analysis.moral,
                            "usage": random.sample(daily_idiom.idiom_analysis.usage, min(3, len(daily_idiom.idiom_analysis.usage))),
                            "comments": daily_idiom.idiom_analysis.comments,
                            "date": daily_idiom.date
                        })
                raise
                
        except Exception as e:
            logger.error(f"获取每日成语时出错: {str(e)}", exc_info=True)
            return Response({
                'error': f'获取每日成语失败: {str(e)}',
                'message': '服务器处理请求时出错'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['post'])
    def create_daily_idiom(self, request):
        """手动创建每日成语数据"""
        try:
            today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            
            # 使用get_or_create模式
            try:
                # 先检查是否存在
                existing_daily = DailyIdiom.objects(date=today).first()
                if existing_daily:
                    # 如果存在，直接返回数据
                    return Response({
                        'success': True,
                        'message': '今日成语已存在',
                        'data': {
                            'word': existing_daily.idiom_analysis.idiom.word,
                            'pinyin': existing_daily.idiom_analysis.idiom.pinyin,
                            'explanation': existing_daily.idiom_analysis.idiom.explanation,
                            'date': existing_daily.date
                        }
                    })
                
                # 获取一个随机成语
                idiom = Idiom.objects.first()  # 获取第一个成语，后续可以改为随机
                if not idiom:
                    return Response({'error': '没有可用的成语数据 / No idiom data available'}, status=status.HTTP_404_NOT_FOUND)
                
                # 生成成语分析
                analysis_data = self._generate_idiom_detail(idiom)
                if not analysis_data:
                    return Response({'error': '生成成语分析失败 / Failed to generate idiom analysis'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
                # 获取或创建IdiomAnalysis
                analysis = IdiomAnalysis.objects(idiom=idiom).first()
                if not analysis:
                    now = datetime.utcnow()
                    analysis = IdiomAnalysis(
                        idiom=idiom,
                        characters=analysis_data['characters'],
                        story=analysis_data['story'],
                        moral=analysis_data['moral'],
                        usage=analysis_data['usage'],
                        comments=analysis_data['comments'],
                        created_at=now,
                        updated_at=now
                    )
                    analysis.save()
                    logger.info(f"已创建新的成语分析: {idiom.word}")
                
                # 创建每日成语记录
                try:
                    daily_idiom = DailyIdiom(
                        idiom_analysis=analysis,
                        date=today,
                        created_at=datetime.utcnow()
                    )
                    daily_idiom.save(force_insert=True)
                    logger.info(f"已创建新的每日成语: {idiom.word}")
                    
                    return Response({
                        'success': True,
                        'message': f'成功创建每日成语: {idiom.word}',
                        'data': {
                            'word': idiom.word,
                            'pinyin': idiom.pinyin,
                            'explanation': idiom.explanation,
                            'date': daily_idiom.date
                        }
                    })
                except Exception as e:
                    if "duplicate key error" in str(e).lower():
                        # 如果创建失败是因为并发，重新获取并返回
                        existing_daily = DailyIdiom.objects(date=today).first()
                        if existing_daily:
                            return Response({
                                'success': True,
                                'message': '今日成语已存在',
                                'data': {
                                    'word': existing_daily.idiom_analysis.idiom.word,
                                    'pinyin': existing_daily.idiom_analysis.idiom.pinyin,
                                    'explanation': existing_daily.idiom_analysis.idiom.explanation,
                                    'date': existing_daily.date
                                }
                            })
                    raise
                    
            except Exception as e:
                logger.error(f"创建每日成语时出错: {str(e)}", exc_info=True)
                return Response({
                    'error': f'创建失败: {str(e)}'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
        except Exception as e:
            logger.error(f"创建每日成语时出错: {str(e)}", exc_info=True)
            return Response({
                'error': f'创建失败: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'])
    def clear_cache(self, request, pk=None):
        """清除指定成语的AI分析缓存"""
        try:
            idiom = Idiom.objects(word=pk).first()
            if not idiom:
                return Response({
                    'success': False,
                    'error': '成语不存在'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # 删除该成语的分析缓存
            deleted = IdiomAnalysis.objects(idiom=idiom).delete()
            
            return Response({
                'success': True,
                'message': f'成功清除成语 "{pk}" 的缓存'
            })
            
        except Exception as e:
            logger.error(f"清除成语缓存时出错: {str(e)}", exc_info=True)
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['post'])
    def cancel_by_word(self, request):
        """通过成语名称取消任务（接收POST请求中的word参数）"""
        try:
            word = request.data.get('word')
            if not word:
                logger.warning("取消任务请求中未提供word参数")
                return Response(
                    {'error': 'word parameter is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
                
            logger.info(f"尝试通过成语名称取消任务: {word}")
            
            # 查找与该成语相关的所有任务
            related_tasks = []
            for task_id, task_info in list(self._tasks.items()):
                if word in task_id or task_info.get('idiom_word') == word:
                    related_tasks.append(task_id)
            
            if not related_tasks:
                logger.warning(f"未找到与成语 '{word}' 相关的任务")
                return Response({
                    'status': 'not_found',
                    'message': f'未找到与成语 "{word}" 相关的任务'
                }, status=status.HTTP_404_NOT_FOUND)
                
            # 取消所有相关任务，但不移除它们
            cancelled_count = 0
            for task_id in related_tasks:
                logger.info(f"取消任务: {task_id}")
                self.update_task(task_id, cancelled=True, status='cancelled')
                # 不再调用 self.remove_task(task_id)
                cancelled_count += 1
                
            logger.info(f"成功取消了 {cancelled_count} 个与成语 '{word}' 相关的任务")
            return Response({
                'status': 'success',
                'message': f'成功取消了 {cancelled_count} 个与成语 "{word}" 相关的任务'
            })
        except Exception as e:
            logger.error(f"通过成语名称取消任务时出错: {str(e)}", exc_info=True)
            return Response({
                'status': 'error',
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
def get_random_tip(request):
    """获取随机成语提示"""
    try:
        # 确保已初始化
        IdiomViewSet.initialize_if_needed()
        
        # 随机获取一个已有分析的成语
        analyses = IdiomAnalysis.objects.all()
        if not analyses:
            return Response({
                'error': '暂无成语提示'
            }, status=status.HTTP_404_NOT_FOUND)

        # 随机选择一个成语分析
        random_analysis = random.choice(analyses)

        if not random_analysis or not random_analysis.idiom:
            return Response({
                'error': '获取成语提示失败'
            }, status=status.HTTP_404_NOT_FOUND)

        return Response({
            'word': random_analysis.idiom.word,
            'literal': random_analysis.comments.get('literal', '暂无释义')
        })
    except Exception as e:
        logger.error(f"获取随机提示时出错: {str(e)}", exc_info=True)
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
def check_idiom_exists(request, word):
    """检查成语是否已经有分析数据"""
    try:
        analysis_exists = IdiomAnalysis.objects.filter(idiom__word=word).exists()
        return Response({
            'exists': analysis_exists,
            'is_first_search': not analysis_exists
        })
    except Exception as e:
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
def get_generation_progress(request, task_id):
    """获取成语生成进度"""
    try:
        logger.info(f"获取任务进度请求: task_id={task_id}")
        
        # 从缓存中获取任务信息
        cache_key = f"task:{task_id}"
        task_info = cache.get(cache_key)
        logger.info(f"从缓存获取的原始任务信息: {task_info}")
        
        # 如果缓存中没有，尝试从内存中获取（兼容旧代码）
        if task_info is None and hasattr(IdiomViewSet, '_tasks'):
            task_info = IdiomViewSet._tasks.get(task_id)
            logger.info(f"从内存中获取的任务信息: {task_info}")
            
            # 如果找到了，同步到缓存
            if task_info:
                cache.set(cache_key, task_info, timeout=settings.TASK_STATUS_TTL)
                logger.info(f"将内存中的任务信息同步到缓存: {task_info}")
        
        # 如果仍然没有找到，返回默认值
        if task_info is None:
            logger.warning(f"未找到任务信息: {task_id}")
            task_info = {
                'status': 'in_progress',
                'progress': 0,
                'message': '正在初始化任务...'
            }
        
        # 获取进度信息
        progress = task_info.get('progress', 0)
        status_value = task_info.get('status', 'in_progress')
        
        logger.info(f"返回进度信息 task_id={task_id}, response={{'status': '{status_value}', 'progress': {progress}}}")
        
        return Response({
            'status': status_value,
            'progress': progress,
            'message': task_info.get('message', '')
        })
        
    except Exception as e:
        logger.error(f"获取生成进度时出错: {str(e)}", exc_info=True)
        return Response({
            'status': 'failed',
            'progress': 0,
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

def get_task_cache_key(task_id):
    """生成一致的缓存键"""
    return f"task:{task_id}"

def set_task_info(task_id, data):
    """设置任务信息到缓存"""
    cache_key = get_task_cache_key(task_id)
    cache.set(cache_key, data, timeout=settings.TASK_STATUS_TTL)
    logger.info(f"设置任务信息 task_id={task_id}, data={data}")

def get_task_info(task_id):
    """从缓存获取任务信息"""
    cache_key = get_task_cache_key(task_id)
    task_info = cache.get(cache_key)
    if task_info is None:
        logger.warning(f"未找到任务信息 task_id={task_id}")
    return task_info

def update_task_info(task_id, updates):
    """更新任务信息"""
    cache_key = get_task_cache_key(task_id)
    task_info = cache.get(cache_key)
    if task_info:
        task_info.update(updates)
        cache.set(cache_key, task_info, timeout=settings.TASK_STATUS_TTL)
        logger.info(f"更新任务信息 task_id={task_id}, updates={updates}")
    else:
        logger.warning(f"尝试更新不存在的任务 task_id={task_id}")