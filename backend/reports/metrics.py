from decimal import Decimal

from django.db.models import Avg, Count, DecimalField, ExpressionWrapper, F, Q, Sum
from django.db.models.functions import Coalesce

from drivers.choices import DriverStatus
from drivers.models import Driver
from fleet.choices import VehicleStatus
from fleet.models import Vehicle
from trips.choices import TripStatus
from trips.models import Trip


MONEY_FIELD = DecimalField(max_digits=14, decimal_places=2)


def dashboard_kpis():
    active_vehicles = Vehicle.objects.active().count()
    available_vehicles = Vehicle.objects.filter(status=VehicleStatus.AVAILABLE).count()
    vehicles_in_maintenance = Vehicle.objects.filter(status=VehicleStatus.IN_SHOP).count()
    active_trips = Trip.objects.filter(status=TripStatus.DISPATCHED).count()
    pending_trips = Trip.objects.filter(status=TripStatus.DRAFT).count()
    drivers_on_duty = Driver.objects.filter(status__in=[DriverStatus.AVAILABLE, DriverStatus.ON_TRIP]).count()
    utilization = Decimal("0.00")
    if active_vehicles:
        utilization = (Decimal(Vehicle.objects.filter(status=VehicleStatus.ON_TRIP).count()) / Decimal(active_vehicles)) * 100

    return {
        "active_vehicles": active_vehicles,
        "available_vehicles": available_vehicles,
        "vehicles_in_maintenance": vehicles_in_maintenance,
        "active_trips": active_trips,
        "pending_trips": pending_trips,
        "drivers_on_duty": drivers_on_duty,
        "fleet_utilization_percent": round(utilization, 2),
    }


def vehicle_report_queryset():
    distance_per_liter = ExpressionWrapper(
        F("trips__planned_distance_km") / F("trips__fuel_consumed_liters"),
        output_field=DecimalField(max_digits=10, decimal_places=2),
    )
    return (
        Vehicle.objects.all()
        .annotate(
            fuel_cost=Coalesce(Sum("fuel_logs__cost"), Decimal("0.00"), output_field=MONEY_FIELD),
            maintenance_cost=Coalesce(Sum("maintenance_logs__total_cost"), Decimal("0.00"), output_field=MONEY_FIELD),
            expense_cost=Coalesce(Sum("expense_logs__amount"), Decimal("0.00"), output_field=MONEY_FIELD),
            completed_trips=Count("trips", filter=Q(trips__status=TripStatus.COMPLETED)),
            fuel_efficiency=Avg(distance_per_liter),
        )
        .annotate(
            operational_cost=F("fuel_cost") + F("maintenance_cost") + F("expense_cost"),
        )
        .order_by("registration_number")
    )
