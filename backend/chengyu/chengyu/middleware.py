import time
import logging
from django.core.cache import cache

logger = logging.getLogger(__name__)

class RedisMonitorMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # 记录Redis操作前的时间
        start_time = time.time()
        
        # 测试Redis连接
        try:
            test_key = f"redis_test_{int(start_time)}"
            cache.set(test_key, "test", 10)
            test_value = cache.get(test_key)
            redis_ok = test_value == "test"
        except Exception as e:
            logger.error(f"Redis操作异常: {str(e)}")
            redis_ok = False
        
        # 处理请求
        response = self.get_response(request)
        
        # 记录Redis操作耗时
        if '/api/' in request.path and not request.path.endswith('/static/'):
            end_time = time.time()
            logger.info(f"请求 {request.path} Redis状态: {'正常' if redis_ok else '异常'}, 耗时: {end_time - start_time:.4f}秒")
        
        return response 