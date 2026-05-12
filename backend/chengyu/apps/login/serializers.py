from rest_framework import serializers
from .models import User, GoogleAuth

class UserSerializer(serializers.Serializer):
    id = serializers.CharField(source='pk', read_only=True)
    email = serializers.EmailField()
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)
    is_verified = serializers.BooleanField(read_only=True)
    avatar_url = serializers.URLField(required=False, allow_null=True)
    display_name = serializers.CharField(required=False, allow_null=True)

    def create(self, validated_data):
        user = User(
            email=validated_data['email'],
            username=validated_data.get('username', validated_data['email']),
            display_name=validated_data.get('display_name'),
            avatar_url=validated_data.get('avatar_url')
        )
        user.set_password(validated_data['password'])
        user.save()
        return user

    def update(self, instance, validated_data):
        for attr, value in validated_data.items():
            if attr == 'password':
                instance.set_password(value)
            else:
                setattr(instance, attr, value)
        instance.save()
        return instance

class GoogleAuthSerializer(serializers.Serializer):
    google_id = serializers.CharField()
    email = serializers.EmailField()
    avatar_url = serializers.URLField(required=False, allow_null=True)
    user = UserSerializer(read_only=True)

    def create(self, validated_data):
        return GoogleAuth(**validated_data).save()

class VerificationCodeSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(required=False)  # 发送验证码时不需要此字段

class VerifyCodeSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField()

class RegisterWithVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    code = serializers.CharField()
    username = serializers.CharField() 