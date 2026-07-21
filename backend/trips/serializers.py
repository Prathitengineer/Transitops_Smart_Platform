from decimal import Decimal

from rest_framework import serializers

from .models import Trip


class TripSerializer(serializers.ModelSerializer):
    vehicle_label = serializers.CharField(source="vehicle.registration_number", read_only=True)
    driver_name = serializers.CharField(source="driver.full_name", read_only=True)

    class Meta:
        model = Trip
        fields = [
            "id",
            "trip_id",
            "vehicle",
            "vehicle_label",
            "driver",
            "driver_name",
            "source",
            "source_lat",
            "source_lng",
            "destination",
            "destination_lat",
            "destination_lng",
            "cargo_weight_kg",
            "planned_distance_km",
            "start_time",
            "end_time",
            "final_odometer_km",
            "fuel_consumed_liters",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "trip_id",
            "start_time",
            "end_time",
            "final_odometer_km",
            "fuel_consumed_liters",
            "status",
            "created_at",
            "updated_at",
        ]


class TripCompleteSerializer(serializers.Serializer):
    final_odometer_km = serializers.IntegerField(min_value=1)
    fuel_consumed_liters = serializers.DecimalField(max_digits=7, decimal_places=2, min_value=Decimal("0.01"))
    fuel_cost = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.00"), required=False, default=Decimal("0.00"))
