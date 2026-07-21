from django.core.exceptions import ValidationError
from rest_framework import decorators, response, status, viewsets

from accounts.permissions import IsFleetManagerOrReadOnly
from .models import Vehicle
from .serializers import VehicleSerializer


class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    serializer_class = VehicleSerializer
    permission_classes = [IsFleetManagerOrReadOnly]
    filterset_fields = ["status", "vehicle_type", "region"]
    search_fields = ["registration_number", "name"]
    ordering_fields = ["registration_number", "created_at", "current_odometer_km"]

    @decorators.action(detail=True, methods=["post"])
    def retire(self, request, pk=None):
        vehicle = self.get_object()
        try:
            vehicle.retire()
        except ValidationError as exc:
            return response.Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
        return response.Response(self.get_serializer(vehicle).data)
