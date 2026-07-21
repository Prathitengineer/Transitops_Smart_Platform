from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models, transaction

from core.models import TimeStampedModel
from .choices import MaintenanceStatus


class MaintenanceLog(TimeStampedModel):
    vehicle = models.ForeignKey("fleet.Vehicle", on_delete=models.PROTECT, related_name="maintenance_logs")
    service_date = models.DateField()
    description = models.TextField()
    total_cost = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    status = models.CharField(max_length=10, choices=MaintenanceStatus.choices, default=MaintenanceStatus.OPEN)

    class Meta:
        ordering = ["-service_date"]
        constraints = [
            models.UniqueConstraint(
                fields=["vehicle"],
                condition=models.Q(status=MaintenanceStatus.OPEN),
                name="one_open_maintenance_per_vehicle",
            )
        ]

    def __str__(self):
        return f"{self.vehicle} - {self.service_date}"

    def clean(self):
        if self.status == MaintenanceStatus.OPEN and self.vehicle_id:
            open_logs = MaintenanceLog.objects.filter(vehicle=self.vehicle, status=MaintenanceStatus.OPEN)
            if self.pk:
                open_logs = open_logs.exclude(pk=self.pk)
            if open_logs.exists():
                raise ValidationError("This vehicle already has an open maintenance log.")

    def save(self, *args, **kwargs):
        is_new = self._state.adding
        old_status = None
        if self.pk:
            old_status = MaintenanceLog.objects.filter(pk=self.pk).values_list("status", flat=True).first()
        self.full_clean()
        with transaction.atomic():
            super().save(*args, **kwargs)
            if is_new and self.status == MaintenanceStatus.OPEN:
                self.vehicle.start_maintenance()
            elif old_status == MaintenanceStatus.OPEN and self.status == MaintenanceStatus.CLOSED:
                self.vehicle.finish_maintenance()

    def close(self):
        self.status = MaintenanceStatus.CLOSED
        self.save(update_fields=["status", "updated_at"])
