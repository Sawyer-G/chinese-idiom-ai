from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import IdiomViewSet, get_random_tip, check_idiom_exists, get_generation_progress

router = DefaultRouter()
router.register(r'', IdiomViewSet, basename='idiom')

urlpatterns = [
    path('check-exists/<str:word>/', check_idiom_exists, name='check-exists'),
    path('generation-progress/<str:task_id>/', get_generation_progress, name='generation-progress'),
    path('cancel-task/<str:task_id>/', IdiomViewSet.as_view({'post': 'cancel_task'}), name='cancel-task'),
    path('cancel-by-word/', IdiomViewSet.as_view({'post': 'cancel_by_word'}), name='cancel-by-word'),
    path('', include(router.urls)),
] 