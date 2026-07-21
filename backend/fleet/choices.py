from django.db import models


class VehicleStatus(models.TextChoices):
    AVAILABLE = "available", "Available"
    ON_TRIP = "on_trip", "On Trip"
    IN_SHOP = "in_shop", "In Shop"
    RETIRED = "retired", "Retired"


class VehicleType(models.TextChoices):
    HEAVY_TRUCK = "heavy_truck", "Heavy Truck"
    CARGO_VAN = "cargo_van", "Cargo Van"
    PICKUP = "pickup", "Pickup"
    MOTORCYCLE = "motorcycle", "Motorcycle"
    TRAILER = "trailer", "Trailer"
