from django.core.exceptions import ValidationError
from rest_framework import decorators, response, status, viewsets

from accounts.permissions import DRIVER, user_role
from .models import Trip
from .serializers import TripCompleteSerializer, TripSerializer


class TripViewSet(viewsets.ModelViewSet):
    serializer_class = TripSerializer
    filterset_fields = ["status", "vehicle", "driver"]
    search_fields = ["source", "destination", "vehicle__registration_number", "driver__full_name"]
    ordering_fields = ["created_at", "start_time", "end_time"]

    def get_queryset(self):
        queryset = Trip.objects.select_related("vehicle", "driver", "driver__user")
        if user_role(self.request.user) == DRIVER:
            return queryset.filter(driver__user=self.request.user)
        return queryset

    @decorators.action(detail=True, methods=["post"], url_path="dispatch", url_name="dispatch")
    def dispatch_trip(self, request, pk=None):
        trip = self.get_object()
        try:
            trip.dispatch()
        except ValidationError as exc:
            return response.Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
        return response.Response(self.get_serializer(trip).data)

    @decorators.action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        trip = self.get_object()
        serializer = TripCompleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            trip.complete(**serializer.validated_data)
        except ValidationError as exc:
            return response.Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
        return response.Response(self.get_serializer(trip).data)

    @decorators.action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        trip = self.get_object()
        try:
            trip.cancel()
        except ValidationError as exc:
            return response.Response({"detail": exc.messages}, status=status.HTTP_400_BAD_REQUEST)
        return response.Response(self.get_serializer(trip).data)
