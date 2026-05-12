from django.urls import path
from .views import (
    SubscriptionView,
    BillingCycleView,
    SubscriptionHistoryView,
    PaddleWebhookView,
    CancelSubscriptionView
)

urlpatterns = [
    path('current/', SubscriptionView.as_view(), name='subscription-current'),
    path('billing-cycle/', BillingCycleView.as_view(), name='subscription-billing-cycle'),
    path('history/', SubscriptionHistoryView.as_view(), name='subscription-history'),
    path('webhook/', PaddleWebhookView.as_view(), name='subscription-webhook'),
    path('cancel/', CancelSubscriptionView.as_view(), name='subscription-cancel'),
] 