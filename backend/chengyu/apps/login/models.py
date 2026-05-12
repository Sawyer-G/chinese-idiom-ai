from mongoengine import Document, StringField, EmailField, BooleanField, DateTimeField, ReferenceField, URLField
from django.contrib.auth.hashers import make_password, check_password
from django.utils.translation import gettext_lazy as _
import datetime

class User(Document):
    username = StringField(max_length=150, required=True)
    email = EmailField(required=True, unique=True)
    password = StringField(required=True)
    is_verified = BooleanField(default=False)
    is_active = BooleanField(default=True)
    avatar_url = URLField(required=False)
    display_name = StringField(max_length=150, required=False)
    created_at = DateTimeField(default=datetime.datetime.now)
    updated_at = DateTimeField(default=datetime.datetime.now)
    verification_code = StringField()
    verification_code_expires = DateTimeField()
    google_id = StringField(unique=True, sparse=True)
    paddle_customer_id = StringField(unique=True, sparse=True)

    meta = {
        'collection': 'users',
        'indexes': [
            'email',
            'username',
            'google_id',
            'paddle_customer_id',
            'created_at'
        ]
    }

    @property
    def id(self):
        return str(self.pk)

    @property
    def _id(self):
        return self.pk

    def set_password(self, raw_password):
        self.password = make_password(raw_password)
        self.save()

    def check_password(self, raw_password):
        """
        验证原始密码是否与存储的哈希匹配
        """
        print(f"验证密码: 原始密码长度={len(raw_password)}, 存储的哈希={self.password[:20]}...")
        result = check_password(raw_password, self.password)
        print(f"密码验证结果: {result}")
        return result

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    def __str__(self):
        return self.display_name or self.username

class GoogleAuth(Document):
    user = ReferenceField('User', required=True)
    google_id = StringField(max_length=255, required=True, unique=True)
    email = EmailField(required=True)
    avatar_url = URLField(required=False, default=None)
    refresh_token = StringField(max_length=255, required=False)  # 添加 refresh_token 字段
    created_at = DateTimeField(default=datetime.datetime.now)
    updated_at = DateTimeField(default=datetime.datetime.now)

    meta = {
        'collection': 'google_auth',
        'indexes': [
            'google_id',
            'user',
            'email'
        ]
    }

    def save(self, *args, **kwargs):
        if not self.created_at:
            self.created_at = datetime.datetime.now()
        self.updated_at = datetime.datetime.now()
        return super(GoogleAuth, self).save(*args, **kwargs)

    def __str__(self):
        return f"{self.email} - {self.google_id}"

class VerificationCode(Document):
    email = StringField(required=True)
    code = StringField(required=True)
    created_at = DateTimeField(default=datetime.datetime.utcnow)
    expires_at = DateTimeField()
    is_used = BooleanField(default=False)
    
    def save(self, *args, **kwargs):
        if not self.expires_at:
            # 设置验证码10分钟后过期
            self.expires_at = self.created_at + datetime.timedelta(minutes=10)
        return super().save(*args, **kwargs)
    
    def is_valid(self):
        now = datetime.datetime.utcnow()
        return not self.is_used and now < self.expires_at
