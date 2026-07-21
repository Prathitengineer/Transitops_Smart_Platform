from rest_framework import serializers


class DashboardSerializer(serializers.Serializer):
    active_vehicles = serializers.IntegerField()
    available_vehicles = serializers.IntegerField()
    vehicles_in_maintenance = serializers.IntegerField()
    active_trips = serializers.IntegerField()
    pending_trips = serializers.IntegerField()
    drivers_on_duty = serializers.IntegerField()
    fleet_utilization_percent = serializers.DecimalField(max_digits=5, decimal_places=2)


class VehicleReportSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    registration_number = serializers.CharField()
    name = serializers.CharField()
    vehicle_type = serializers.CharField()
    status = serializers.CharField()
    region = serializers.CharField()
    fuel_cost = serializers.DecimalField(max_digits=14, decimal_places=2)
    maintenance_cost = serializers.DecimalField(max_digits=14, decimal_places=2)
    expense_cost = serializers.DecimalField(max_digits=14, decimal_places=2)
    operational_cost = serializers.DecimalField(max_digits=14, decimal_places=2)
    fuel_efficiency = serializers.DecimalField(max_digits=10, decimal_places=2, allow_null=True)
    completed_trips = serializers.IntegerField()
