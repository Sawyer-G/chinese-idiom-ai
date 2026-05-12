from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SupportViewSet, FAQViewSet

router = DefaultRouter()
router.register(r'tickets', SupportViewSet, basename='support-ticket')
router.register(r'faqs', FAQViewSet, basename='faq')

urlpatterns = [
    path('contact/', SupportViewSet.as_view({'post': 'create'}), name='contact'),
    path('', include(router.urls)),
] 