from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.permissions import DRIVER, FINANCIAL_ANALYST, FLEET_MANAGER, SAFETY_OFFICER
from drivers.choices import LicenseCategory
from drivers.models import Driver
from fleet.choices import VehicleType
from fleet.models import Vehicle


User = get_user_model()


class Command(BaseCommand):
    help = "Seed demo users, drivers, and vehicles for local development."

    def handle(self, *args, **options):
        call_command("seed_roles")
        with transaction.atomic():
            self._user("fleet@example.com", FLEET_MANAGER, "Fleet", "Manager")
            driver_user = self._user("driver@example.com", DRIVER, "Alex", "Driver")
            self._user("safety@example.com", SAFETY_OFFICER, "Safety", "Officer")
            self._user("finance@example.com", FINANCIAL_ANALYST, "Financial", "Analyst")

            Driver.objects.get_or_create(
                user=driver_user,
                defaults={
                    "full_name": "Alex Driver",
                    "license_number": "DL-1001",
                    "license_category": LicenseCategory.COMMERCIAL,
                    "license_expiry_date": timezone.localdate() + timedelta(days=180),
                    "contact_number": "+911234567890",
                    "safety_score": 96,
                },
            )
            Vehicle.objects.get_or_create(
                registration_number="VAN-05",
                defaults={
                    "name": "Urban Cargo Van",
                    "vehicle_type": VehicleType.CARGO_VAN,
                    "max_load_capacity_kg": "500.00",
                    "current_odometer_km": 900,
                    "acquisition_cost": "850000.00",
                    "region": "North",
                },
            )
            Vehicle.objects.get_or_create(
                registration_number="TRK-12",
                defaults={
                    "name": "Heavy Line Truck",
                    "vehicle_type": VehicleType.HEAVY_TRUCK,
                    "max_load_capacity_kg": "3000.00",
                    "current_odometer_km": 3000,
                    "acquisition_cost": "2500000.00",
                    "region": "West",
                },
            )
        self.stdout.write(self.style.SUCCESS("Demo data ready. Password for all demo users: TransitOps@123"))

    def _user(self, email, group_name, first_name, last_name):
        user, created = User.objects.get_or_create(
            email=email,
            defaults={"first_name": first_name, "last_name": last_name, "is_active": True},
        )
        if created:
            user.set_password("TransitOps@123")
            user.save(update_fields=["password"])
        group = Group.objects.get(name=group_name)
        user.groups.set([group])
        return user
