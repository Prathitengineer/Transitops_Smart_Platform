from django.urls import path

from .views import AIChatAPIView, AIStatusAPIView


urlpatterns = [
    path("status/", AIStatusAPIView.as_view(), name="ai-status"),
    path("chat/", AIChatAPIView.as_view(), name="ai-chat"),
]
