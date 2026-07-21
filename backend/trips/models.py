import uuid

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models, transaction
from django.utils import timezone

from core.models import TimeStampedModel
from .choices import TripStatus


class Trip(TimeStampedModel):
    trip_id = models.UUIDField(default=uuid.uuid4, editable=False, unique=True, db_index=True)
    vehicle = models.ForeignKey("fleet.Vehicle", on_delete=models.PROTECT, related_name="trips")
    driver = models.ForeignKey("drivers.Driver", on_delete=models.PROTECT, related_name="trips")
    source = models.CharField(max_length=255)
    source_lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    source_lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    destination = models.CharField(max_length=255)
    destination_lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    destination_lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    cargo_weight_kg = models.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(0.01)])
    planned_distance_km = models.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(0.01)])
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    final_odometer_km = models.PositiveIntegerField(null=True, blank=True)
    fuel_consumed_liters = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=20, choices=TripStatus.choices, default=TripStatus.DRAFT)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return str(self.trip_id)

    def clean(self):
        if self.vehicle_id and self.cargo_weight_kg > self.vehicle.max_load_capacity_kg:
            raise ValidationError({"cargo_weight_kg": "Cargo weight exceeds vehicle capacity."})

    def dispatch(self):
        if self.status != TripStatus.DRAFT:
            raise ValidationError("Only draft trips can be dispatched.")
        self.clean()
        if not self.vehicle.is_dispatchable:
            raise ValidationError("Vehicle is not available for dispatch.")
        if not self.driver.is_dispatch_eligible:
            raise ValidationError("Driver is not eligible for dispatch.")

        with transaction.atomic():
            self.vehicle.start_trip()
            self.driver.start_trip()
            self.status = TripStatus.DISPATCHED
            self.start_time = timezone.now()
            self.save(update_fields=["status", "start_time", "updated_at"])

    def complete(self, final_odometer_km, fuel_consumed_liters, fuel_cost=0):
        if self.status != TripStatus.DISPATCHED:
            raise ValidationError("Only dispatched trips can be completed.")
        if fuel_consumed_liters <= 0:
            raise ValidationError("Fuel consumed must be greater than zero.")

        with transaction.atomic():
            self.vehicle.complete_trip(final_odometer_km)
            self.driver.complete_trip()
            self.status = TripStatus.COMPLETED
            self.end_time = timezone.now()
            self.final_odometer_km = final_odometer_km
            self.fuel_consumed_liters = fuel_consumed_liters
            self.save(update_fields=["status", "end_time", "final_odometer_km", "fuel_consumed_liters", "updated_at"])

            from finance.models import FuelLog

            FuelLog.objects.create(
                vehicle=self.vehicle,
                trip=self,
                liters=fuel_consumed_liters,
                cost=fuel_cost,
                date=timezone.localdate(),
            )

    def cancel(self):
        if self.status != TripStatus.DISPATCHED:
            raise ValidationError("Only dispatched trips can be cancelled.")
        with transaction.atomic():
            self.vehicle.release_from_trip()
            self.driver.complete_trip()
            self.status = TripStatus.CANCELLED
            self.end_time = timezone.now()
            self.save(update_fields=["status", "end_time", "updated_at"])
