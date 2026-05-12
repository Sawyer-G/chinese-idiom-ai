"""
WSGI config for chengyu project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.1/howto/deployment/wsgi/
"""

import os
import logging
from django.core.wsgi import get_wsgi_application
from django.core.cache import cache
from django.conf import settings

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'chengyu.settings')

# 设置日志
logger = logging.getLogger(__name__)

# 检查Redis连接
try:
    cache.set('redis_health_check', 'ok', 10)
    result = cache.get('redis_health_check')
    if result == 'ok':
        logger.info("Redis连接正常")
    else:
        logger.error("Redis连接异常：无法设置和获取测试键")
except Exception as e:
    logger.error(f"Redis连接异常：{str(e)}")

application = get_wsgi_application()
