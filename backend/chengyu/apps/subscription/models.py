from django.db import models
from mongoengine import Document, StringField, DateTimeField, BooleanField, FloatField, ReferenceField, IntField
from datetime import datetime
from apps.login.models import User

# Create your models here.

class Subscription(Document):
    user = ReferenceField(User, required=True)
    paddle_subscription_id = StringField(required=True, unique=True, sparse=True)
    plan_type = StringField(required=True, choices=['free', 'one_time', 'recurring'])
    status = StringField(required=True, choices=['active', 'cancelled', 'expired'])
    current_period_start = DateTimeField(required=True)
    current_period_end = DateTimeField(required=True)
    cancel_at_period_end = BooleanField(default=False)
    price_id = StringField(required=True)
    amount = FloatField(required=True)
    currency = StringField(required=True, default='USD')
    quantity = IntField(default=1)
    created_at = DateTimeField(default=datetime.utcnow)
    updated_at = DateTimeField(default=datetime.utcnow)

    meta = {
        'collection': 'subscriptions',
        'indexes': [
            'user',
            'paddle_subscription_id',
            ('user', 'status'),
            'created_at',
            'current_period_end'
        ]
    }

class SubscriptionHistory(Document):
    user = ReferenceField(User, required=True)
    subscription = ReferenceField(Subscription, required=True)
    action = StringField(required=True, choices=['created', 'renewed', 'cancelled', 'expired'])
    plan_type = StringField(required=True, choices=['free', 'one_time', 'recurring'])
    amount = FloatField(required=True)
    currency = StringField(required=True, default='USD')
    quantity = IntField(default=1)
    created_at = DateTimeField(default=datetime.utcnow)

    meta = {
        'collection': 'subscription_history',
        'indexes': [
            'user',
            'subscription',
            'created_at'
        ]
    }

class PaddleWebhookEvent(Document):
    event_type = StringField(required=True)
    event_id = StringField(required=True, unique=True)
    occurred_at = DateTimeField(required=True)
    data = StringField(required=True)  # Store raw JSON data
    processed = BooleanField(default=False)
    processed_at = DateTimeField()
    created_at = DateTimeField(default=datetime.utcnow)

    meta = {
        'collection': 'paddle_webhook_events',
        'indexes': [
            'event_id',
            'event_type',
            'occurred_at',
            'processed'
        ]
    }
