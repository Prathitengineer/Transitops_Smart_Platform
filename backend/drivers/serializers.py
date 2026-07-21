from rest_framework import serializers

from .models import Driver


class DriverSerializer(serializers.ModelSerializer):
    license_is_expired = serializers.BooleanField(read_only=True)
    is_dispatch_eligible = serializers.BooleanField(read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = Driver
        fields = [
            "id",
            "user",
            "user_email",
            "full_name",
            "license_number",
            "license_category",
            "license_expiry_date",
            "contact_number",
            "safety_score",
            "status",
            "license_is_expired",
            "is_dispatch_eligible",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["status", "created_at", "updated_at"]
