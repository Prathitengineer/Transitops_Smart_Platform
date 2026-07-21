from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models

from core.models import TimeStampedModel
from .choices import VehicleStatus, VehicleType


class VehicleQuerySet(models.QuerySet):
    def dispatchable(self):
        return self.filter(status=VehicleStatus.AVAILABLE)

    def active(self):
        return self.exclude(status=VehicleStatus.RETIRED)


class Vehicle(TimeStampedModel):
    registration_number = models.CharField(max_length=20, unique=True, db_index=True)
    name = models.CharField(max_length=100)
    vehicle_type = models.CharField(max_length=30, choices=VehicleType.choices)
    max_load_capacity_kg = models.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(0.01)])
    current_odometer_km = models.PositiveIntegerField(default=0)
    engine_hours = models.PositiveIntegerField(default=0)
    acquisition_cost = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0.01)])
    region = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=20, choices=VehicleStatus.choices, default=VehicleStatus.AVAILABLE)

    objects = VehicleQuerySet.as_manager()

    class Meta:
        ordering = ["registration_number"]

    def __str__(self):
        return f"{self.registration_number} - {self.name}"

    @property
    def is_dispatchable(self):
        return self.status == VehicleStatus.AVAILABLE

    def start_trip(self):
        if self.status != VehicleStatus.AVAILABLE:
            raise ValidationError("Only available vehicles can be dispatched.")
        self.status = VehicleStatus.ON_TRIP
        self.save(update_fields=["status", "updated_at"])

    def complete_trip(self, final_odometer_km):
        if self.status != VehicleStatus.ON_TRIP:
            raise ValidationError("Only vehicles on a trip can complete a trip.")
        if final_odometer_km <= self.current_odometer_km:
            raise ValidationError("Final odometer must be greater than current odometer.")
        self.current_odometer_km = final_odometer_km
        self.status = VehicleStatus.AVAILABLE
        self.save(update_fields=["current_odometer_km", "status", "updated_at"])

    def release_from_trip(self):
        if self.status == VehicleStatus.ON_TRIP:
            self.status = VehicleStatus.AVAILABLE
            self.save(update_fields=["status", "updated_at"])

    def start_maintenance(self):
        if self.status != VehicleStatus.AVAILABLE:
            raise ValidationError("Only available vehicles can be sent to maintenance.")
        self.status = VehicleStatus.IN_SHOP
        self.save(update_fields=["status", "updated_at"])

    def finish_maintenance(self):
        if self.status == VehicleStatus.IN_SHOP:
            self.status = VehicleStatus.AVAILABLE
            self.save(update_fields=["status", "updated_at"])

    def retire(self):
        if self.status == VehicleStatus.ON_TRIP:
            raise ValidationError("A vehicle on trip cannot be retired.")
        self.status = VehicleStatus.RETIRED
        self.save(update_fields=["status", "updated_at"])
