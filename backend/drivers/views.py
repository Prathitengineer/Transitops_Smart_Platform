from django.core.exceptions import ValidationError
from rest_framework import decorators, response, status, viewsets

from accounts.permissions import IsSafetyOfficerOrReadOnly
from .models import Driver
from .serializers import DriverSerializer


class DriverViewSet(viewsets.ModelViewSet):
    queryset = Driver.objects.select_related("user").all()
    serializer_class = DriverSerializer
    permission_classes = [IsSafetyOfficerOrReadOnly]
    filterset_fields = ["status", "license_category"]
    search_fields = ["full_name", "license_number", "user__email"]
    ordering_fields = ["full_name", "license_expiry_date", "safety_score"]

    @decorators.action(detail=True, methods=["post"])
    def suspend(self, request, pk=None):
        driver = self.get_object()
        try:
            driver.suspend()
        except ValidationError as exc:
            return response.Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
        return response.Response(self.get_serializer(driver).data)

    @decorators.action(detail=True, methods=["post"])
    def reinstate(self, request, pk=None):
        driver = self.get_object()
        try:
            driver.reinstate()
        except ValidationError as exc:
            return response.Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
        return response.Response(self.get_serializer(driver).data)
