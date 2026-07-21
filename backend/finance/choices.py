from django.db import models


class ExpenseType(models.TextChoices):
    TOLL = "toll", "Toll"
    FINE = "fine", "Fine"
    PARKING = "parking", "Parking"
    OTHER = "other", "Other"
