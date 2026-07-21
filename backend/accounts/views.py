from django.contrib.auth import get_user_model
from rest_framework import generics, viewsets
from rest_framework.permissions import IsAdminUser, IsAuthenticated

from .serializers import UserSerializer


User = get_user_model()


class MeView(generics.RetrieveUpdateAPIView):
    """
    GET  /api/auth/me/  — returns logged-in user profile
    PATCH/PUT /api/auth/me/ — updates first_name, last_name, phone_number
    """
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "put", "head", "options"]

    def get_object(self):
        return self.request.user


class UserViewSet(viewsets.ModelViewSet):
    """Admin-only CRUD for managing all users."""
    queryset = User.objects.all().order_by("email")
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]
