from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from core.models import TimeStampedModel
from .choices import DriverStatus, LicenseCategory


class DriverQuerySet(models.QuerySet):
    def eligible(self):
        return self.filter(
            status=DriverStatus.AVAILABLE,
            license_expiry_date__gte=timezone.localdate(),
        )


class Driver(TimeStampedModel):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="driver_profile")
    full_name = models.CharField(max_length=150)
    license_number = models.CharField(max_length=30, unique=True, db_index=True)
    license_category = models.CharField(max_length=20, choices=LicenseCategory.choices)
    license_expiry_date = models.DateField()
    contact_number = models.CharField(max_length=20)
    safety_score = models.PositiveSmallIntegerField(default=100, validators=[MinValueValidator(0), MaxValueValidator(100)])
    status = models.CharField(max_length=20, choices=DriverStatus.choices, default=DriverStatus.AVAILABLE)

    objects = DriverQuerySet.as_manager()

    class Meta:
        ordering = ["full_name"]

    def __str__(self):
        return self.full_name

    @property
    def license_is_expired(self):
        return self.license_expiry_date < timezone.localdate()

    @property
    def is_dispatch_eligible(self):
        return self.status == DriverStatus.AVAILABLE and not self.license_is_expired

    def start_trip(self):
        if not self.is_dispatch_eligible:
            raise ValidationError("Driver is not eligible for dispatch.")
        self.status = DriverStatus.ON_TRIP
        self.save(update_fields=["status", "updated_at"])

    def complete_trip(self):
        if self.status == DriverStatus.ON_TRIP:
            self.status = DriverStatus.AVAILABLE
            self.save(update_fields=["status", "updated_at"])

    def suspend(self):
        if self.status == DriverStatus.ON_TRIP:
            raise ValidationError("A driver on trip cannot be suspended.")
        self.status = DriverStatus.SUSPENDED
        self.save(update_fields=["status", "updated_at"])

    def reinstate(self):
        if self.license_is_expired:
            raise ValidationError("A driver with an expired license cannot be reinstated.")
        self.status = DriverStatus.AVAILABLE
        self.save(update_fields=["status", "updated_at"])
