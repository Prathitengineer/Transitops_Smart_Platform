from django.core.exceptions import ValidationError
from rest_framework import decorators, response, status, viewsets

from accounts.permissions import IsFleetManagerOrReadOnly
from .models import MaintenanceLog
from .serializers import MaintenanceLogSerializer


class MaintenanceLogViewSet(viewsets.ModelViewSet):
    queryset = MaintenanceLog.objects.select_related("vehicle").all()
    serializer_class = MaintenanceLogSerializer
    permission_classes = [IsFleetManagerOrReadOnly]
    filterset_fields = ["status", "vehicle"]
    search_fields = ["vehicle__registration_number", "description"]
    ordering_fields = ["service_date", "total_cost", "created_at"]

    @decorators.action(detail=True, methods=["post"])
    def close(self, request, pk=None):
        log = self.get_object()
        try:
            log.close()
        except ValidationError as exc:
            return response.Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
        return response.Response(self.get_serializer(log).data)
