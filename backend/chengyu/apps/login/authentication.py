from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.settings import api_settings
from bson import ObjectId
from .models import User

class MongoJWTAuthentication(JWTAuthentication):
    def get_user(self, validated_token):
        """
        获取用户，支持 MongoDB 的 ObjectId
        """
        try:
            user_id = validated_token[api_settings.USER_ID_CLAIM]
            if isinstance(user_id, str):
                user_id = ObjectId(user_id)
            user = User.objects(pk=user_id).first()
            if user is None:
                raise User.DoesNotExist
            return user
        except Exception as e:
            print(f"Authentication error: {str(e)}")
            raise User.DoesNotExist 