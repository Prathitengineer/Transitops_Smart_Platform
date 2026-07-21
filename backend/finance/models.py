from django.core.validators import MinValueValidator
from django.db import models

from core.models import TimeStampedModel
from .choices import ExpenseType


class FuelLog(TimeStampedModel):
    vehicle = models.ForeignKey("fleet.Vehicle", on_delete=models.PROTECT, related_name="fuel_logs")
    trip = models.ForeignKey("trips.Trip", on_delete=models.SET_NULL, related_name="fuel_logs", null=True, blank=True)
    liters = models.DecimalField(max_digits=7, decimal_places=2, validators=[MinValueValidator(0.01)])
    cost = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    date = models.DateField()

    class Meta:
        ordering = ["-date"]

    def __str__(self):
        return f"{self.vehicle} - {self.liters}L"


class ExpenseLog(TimeStampedModel):
    vehicle = models.ForeignKey("fleet.Vehicle", on_delete=models.PROTECT, related_name="expense_logs")
    trip = models.ForeignKey("trips.Trip", on_delete=models.SET_NULL, related_name="expense_logs", null=True, blank=True)
    expense_type = models.CharField(max_length=30, choices=ExpenseType.choices)
    amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    date = models.DateField()
    notes = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["-date"]

    def __str__(self):
        return f"{self.vehicle} - {self.expense_type} - {self.amount}"
