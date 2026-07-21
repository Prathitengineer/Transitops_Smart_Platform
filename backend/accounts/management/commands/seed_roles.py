from django.contrib.auth.models import Group
from django.core.management.base import BaseCommand

from accounts.permissions import DRIVER, FINANCIAL_ANALYST, FLEET_MANAGER, SAFETY_OFFICER


class Command(BaseCommand):
    help = "Create the fixed TransitOps user roles."

    def handle(self, *args, **options):
        for name in [FLEET_MANAGER, DRIVER, SAFETY_OFFICER, FINANCIAL_ANALYST]:
            Group.objects.get_or_create(name=name)
        self.stdout.write(self.style.SUCCESS("TransitOps roles are ready."))
