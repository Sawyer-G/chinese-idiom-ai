from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.conf import settings
import openai
import logging
from .models import ChatMessage
from .serializers import ChatMessageSerializer
import json
import os
from rest_framework.views import APIView
from openai import OpenAI
from datetime import datetime

logger = logging.getLogger(__name__)

class ChatViewSet(viewsets.ModelViewSet):
    serializer_class = ChatMessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ChatMessage.objects(user_id=str(self.request.user.id))

    def create(self, request, *args, **kwargs):
        logger.info(f"接收到用户 {request.user.username} 的新对话请求")
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # 配置DeepSeek API
        openai.api_key = settings.DEEPSEEK_API_KEY
        openai.api_base = settings.DEEPSEEK_BASE_URL
        
        logger.debug(f"API Base URL: {settings.DEEPSEEK_BASE_URL}")
        logger.debug(f"API Key 已配置: {bool(settings.DEEPSEEK_API_KEY)}")

        try:
            logger.info("开始调用 DeepSeek API")
            # 调用DeepSeek API
            response = openai.ChatCompletion.create(
                model="deepseek-chat",
                messages=[
                    {"role": "user", "content": serializer.validated_data['message']}
                ]
            )
            
            logger.info("成功收到 DeepSeek API 响应")
            logger.debug(f"API 响应内容: {response}")
            
            # 保存消息和响应
            chat_message = ChatMessage(
                user_id=str(request.user.id),
                message=serializer.validated_data['message'],
                response=response.choices[0].message.content,
                created_at=datetime.now()
            ).save()
            
            return Response(self.get_serializer(chat_message).data, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"处理聊天请求时发生错误: {str(e)}", exc_info=True)
            return Response(
                {'error': f'处理失败 / Failed to process: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class IdiomSearchView(APIView):
    def __init__(self):
        super().__init__()
        # 加载成语数据
        data_dir = os.path.join(settings.BASE_DIR, 'data')
        self.idioms = []
        
        # 加载两个成语数据文件
        for file_name in ['idiom-1.json', 'idiom-2.json']:
            file_path = os.path.join(data_dir, file_name)
            if os.path.exists(file_path):
                with open(file_path, 'r', encoding='utf-8') as f:
                    self.idioms.extend(json.load(f))

        # 初始化AI客户端
        self.client = OpenAI(
            api_key=os.getenv('DEEPSEEK_API_KEY'),
            base_url=os.getenv('DEEPSEEK_BASE_URL')
        )

    def post(self, request):
        query = request.data.get('query', '').strip()
        if not query:
            return Response({'error': '缺少 query 参数 / Query is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 判断输入是中文还是英文
            is_chinese = any('\u4e00' <= char <= '\u9fff' for char in query)
            
            if is_chinese:
                # 直接搜索成语数据
                results = self._search_chinese_idioms(query)
            else:
                # 使用AI翻译并找到相关成语
                results = self._search_english_query(query)

            return Response({
                'success': True,
                'results': results[:5]  # 限制返回最多5个结果
            })

        except Exception as e:
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _search_chinese_idioms(self, query):
        """搜索中文成语"""
        results = []
        for idiom in self.idioms:
            if query in idiom['word'] or query in idiom['pinyin']:
                results.append({
                    'word': idiom['word'],
                    'pinyin': idiom['pinyin'],
                    'explanation': idiom['explanation'],
                    'example': idiom.get('example', ''),
                    'english_translation': self._get_english_translation(idiom)
                })
        return results

    def _search_english_query(self, query):
        """处理英文查询"""
        # 使用AI来理解英文查询并找到相关成语
        prompt = f"""
        Based on the following English query: "{query}"
        Find Chinese idioms (成语) that express similar meanings or concepts.
        Please analyze the query and provide relevant Chinese idioms.
        Only provide the Chinese characters of the idioms, separated by commas.
        """

        response = self.client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {"role": "user", "content": prompt}
            ]
        )

        # 获取AI建议的成语列表
        suggested_idioms = response.choices[0].message.content.split(',')
        
        # 搜索这些成语的详细信息
        results = []
        for suggested in suggested_idioms:
            suggested = suggested.strip()
            for idiom in self.idioms:
                if suggested == idiom['word']:
                    results.append({
                        'word': idiom['word'],
                        'pinyin': idiom['pinyin'],
                        'explanation': idiom['explanation'],
                        'example': idiom.get('example', ''),
                        'english_translation': self._get_english_translation(idiom)
                    })
        return results

    def _get_english_translation(self, idiom):
        """获取成语的英文翻译"""
        prompt = f"""
        Translate and explain the following Chinese idiom for English speakers:
        Chinese: {idiom['word']}
        Meaning: {idiom['explanation']}
        
        Provide a concise English translation and explanation.
        """

        response = self.client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {"role": "user", "content": prompt}
            ]
        )

        return response.choices[0].message.content.strip() 