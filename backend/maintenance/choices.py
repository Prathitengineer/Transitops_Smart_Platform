from django.db import models


class MaintenanceStatus(models.TextChoices):
    OPEN = "open", "Open"
    CLOSED = "closed", "Closed"
