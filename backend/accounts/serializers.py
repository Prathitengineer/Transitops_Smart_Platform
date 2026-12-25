from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework import serializers


User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    role = serializers.CharField(read_only=True)
    full_name = serializers.CharField(read_only=True)
    group = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = [
            "id", "email", "first_name", "last_name",
            "full_name", "phone_number", "is_active", "is_superuser", "role", "group",
        ]
        read_only_fields = ["email", "is_active", "is_superuser"]

    def create(self, validated_data):
        group_name = validated_data.pop("group", None)
        user = User.objects.create_user(**validated_data)
        if group_name:
            group = Group.objects.get(name=group_name)
            user.groups.set([group])
        return user

    def update(self, instance, validated_data):
        # Prevent role change from this endpoint
        validated_data.pop("group", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance
