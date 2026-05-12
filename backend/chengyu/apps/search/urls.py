from django.urls import path
from .views import SearchView, check_database, RecordIdiomViewView, CancelSearchView

urlpatterns = [
    path('', SearchView.as_view(), name='search'),
    path('check-database/', check_database, name='check_database'),
    path('record-view/', RecordIdiomViewView.as_view(), name='record_view'),
    path('<str:task_id>/cancel', CancelSearchView.as_view(), name='cancel_search'),
] 