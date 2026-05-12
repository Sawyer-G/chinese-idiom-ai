from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, LoginView, GoogleLoginView, SendVerificationCodeView,
    VerifyCodeView, RegisterWithVerificationView, CheckGoogleAuthView, ProxyImageView, ResetPasswordView
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('google/', GoogleLoginView.as_view(), name='google_login'),
    path('check-google-auth/', CheckGoogleAuthView.as_view(), name='check_google_auth'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('send-verification-code/', SendVerificationCodeView.as_view(), name='send_verification_code'),
    path('verify-code/', VerifyCodeView.as_view(), name='verify_code'),
    path('register-with-verification/', RegisterWithVerificationView.as_view(), name='register_with_verification'),
    path('proxy/image/', ProxyImageView.as_view(), name='proxy_image'),
    path('reset-password/', ResetPasswordView.as_view(), name='reset_password'),
] 