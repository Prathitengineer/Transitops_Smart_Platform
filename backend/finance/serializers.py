from rest_framework import serializers

from .models import ExpenseLog, FuelLog


class FuelLogSerializer(serializers.ModelSerializer):
    vehicle_label = serializers.CharField(source="vehicle.registration_number", read_only=True)

    class Meta:
        model = FuelLog
        fields = ["id", "vehicle", "vehicle_label", "trip", "liters", "cost", "date", "created_at", "updated_at"]
        read_only_fields = ["created_at", "updated_at"]


class ExpenseLogSerializer(serializers.ModelSerializer):
    vehicle_label = serializers.CharField(source="vehicle.registration_number", read_only=True)

    class Meta:
        model = ExpenseLog
        fields = [
            "id",
            "vehicle",
            "vehicle_label",
            "trip",
            "expense_type",
            "amount",
            "date",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]
