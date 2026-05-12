from rest_framework import serializers
from .models import Idiom, IdiomAnalysis

class IdiomSerializer(serializers.Serializer):
    word = serializers.CharField()
    pinyin = serializers.CharField()
    explanation = serializers.CharField()
    english_explanation = serializers.CharField(required=False, allow_null=True)
    example = serializers.CharField(required=False, allow_null=True)
    source = serializers.CharField(required=False, allow_null=True)
    similar = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    opposite = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    categories = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    first_searched_at = serializers.DateTimeField(required=False, allow_null=True)
    search_count = serializers.IntegerField(required=False, default=0)
    task_id = serializers.CharField(required=False, allow_null=True)

    def to_representation(self, instance):
        """
        将MongoEngine文档对象转换为Python原生数据类型
        """
        return {
            'word': instance.word,
            'pinyin': instance.pinyin,
            'explanation': instance.explanation,
            'english_explanation': getattr(instance, 'english_explanation', None),
            'example': getattr(instance, 'example', None),
            'source': getattr(instance, 'source', None),
            'similar': getattr(instance, 'similar', []),
            'opposite': getattr(instance, 'opposite', []),
            'categories': getattr(instance, 'categories', []),
            'first_searched_at': getattr(instance, 'first_searched_at', None),
            'search_count': getattr(instance, 'search_count', 0),
            'task_id': getattr(instance, 'task_id', None)
        }

class IdiomAnalysisSerializer(serializers.Serializer):
    idiom = IdiomSerializer()
    characters = serializers.ListField(child=serializers.DictField(), required=False, default=list)
    story = serializers.ListField(child=serializers.DictField(), required=False, default=list)
    moral = serializers.ListField(child=serializers.DictField(), required=False, default=list)
    usage = serializers.ListField(child=serializers.DictField(), required=False, default=list)
    comments = serializers.DictField(required=False, default=dict)
    created_at = serializers.DateTimeField()
    updated_at = serializers.DateTimeField()

    def to_representation(self, instance):
        """
        将MongoEngine文档对象转换为Python原生数据类型
        """
        return {
            'idiom': IdiomSerializer(instance.idiom).data,
            'characters': instance.characters,
            'story': instance.story,
            'moral': instance.moral,
            'usage': instance.usage,
            'comments': instance.comments,
            'created_at': instance.created_at,
            'updated_at': instance.updated_at
        } 