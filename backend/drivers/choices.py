from django.db import models


class DriverStatus(models.TextChoices):
    AVAILABLE = "available", "Available"
    ON_TRIP = "on_trip", "On Trip"
    OFF_DUTY = "off_duty", "Off Duty"
    SUSPENDED = "suspended", "Suspended"


class LicenseCategory(models.TextChoices):
    LIGHT = "light", "Light Vehicle"
    HEAVY = "heavy", "Heavy Vehicle"
    COMMERCIAL = "commercial", "Commercial"
    MOTORCYCLE = "motorcycle", "Motorcycle"
