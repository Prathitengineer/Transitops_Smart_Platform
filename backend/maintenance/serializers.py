from rest_framework import serializers

from .models import MaintenanceLog


class MaintenanceLogSerializer(serializers.ModelSerializer):
    vehicle_label = serializers.CharField(source="vehicle.registration_number", read_only=True)

    class Meta:
        model = MaintenanceLog
        fields = [
            "id",
            "vehicle",
            "vehicle_label",
            "service_date",
            "description",
            "total_cost",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["status", "created_at", "updated_at"]
