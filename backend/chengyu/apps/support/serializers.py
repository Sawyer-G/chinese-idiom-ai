from rest_framework import serializers
from .models import SupportTicket, FAQ

class SupportTicketSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    subject = serializers.CharField(required=True)
    message = serializers.CharField(required=True)
    email = serializers.EmailField(required=True)
    created_at = serializers.DateTimeField(read_only=True)
    is_resolved = serializers.BooleanField(read_only=True)
    
    def create(self, validated_data):
        return SupportTicket(**validated_data).save()

class FAQSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    question = serializers.CharField()
    answer = serializers.CharField()
    order = serializers.IntegerField(default=0)
    is_active = serializers.BooleanField(default=True) 