from mongoengine import Document, StringField, DateTimeField, ReferenceField
from django.contrib.auth.models import User

class ChatMessage(Document):
    user_id = StringField(required=True)  # 存储Django User的id
    message = StringField(required=True)
    response = StringField(required=True)
    created_at = DateTimeField()

    meta = {
        'collection': 'chat_messages',
        'ordering': ['-created_at']
    }

    def __str__(self):
        return f"{self.user_id}: {self.message[:50]}..." 