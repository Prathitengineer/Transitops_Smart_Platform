from rest_framework import serializers

from .models import Vehicle


class VehicleSerializer(serializers.ModelSerializer):
    is_dispatchable = serializers.BooleanField(read_only=True)

    class Meta:
        model = Vehicle
        fields = [
            "id",
            "registration_number",
            "name",
            "vehicle_type",
            "max_load_capacity_kg",
            "current_odometer_km",
            "engine_hours",
            "acquisition_cost",
            "region",
            "status",
            "is_dispatchable",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["status", "created_at", "updated_at"]
