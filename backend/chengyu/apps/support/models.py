from mongoengine import Document, StringField, DateTimeField, BooleanField, ReferenceField
from apps.login.models import User
import datetime

class SupportTicket(Document):
    subject = StringField(required=True)
    message = StringField(required=True)
    email = StringField(required=True)
    user = ReferenceField(User, required=False)
    created_at = DateTimeField(default=datetime.datetime.now)
    is_resolved = BooleanField(default=False)
    resolved_at = DateTimeField()
    
    meta = {
        'collection': 'support_tickets',
        'ordering': ['-created_at'],
        'indexes': [
            'email',
            'user',
            'created_at',
            'is_resolved'
        ]
    }
    
    def __str__(self):
        return f"{self.email} - {self.subject}"

class FAQ(Document):
    question = StringField(required=True)
    answer = StringField(required=True)
    order = StringField(default=0)
    is_active = BooleanField(default=True)
    created_at = DateTimeField(default=datetime.datetime.now)
    updated_at = DateTimeField(default=datetime.datetime.now)
    
    meta = {
        'collection': 'faqs',
        'ordering': ['order', '-updated_at'],
        'indexes': [
            'order',
            'is_active'
        ]
    }
    
    def __str__(self):
        return self.question 