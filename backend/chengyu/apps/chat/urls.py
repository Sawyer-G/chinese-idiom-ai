from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ChatViewSet

router = DefaultRouter()
router.register(r'messages', ChatViewSet, basename='chat-message')

urlpatterns = [
    path('', include(router.urls)),
] 