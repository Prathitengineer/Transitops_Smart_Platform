from django.contrib import admin

from .models import MaintenanceLog


@admin.register(MaintenanceLog)
class MaintenanceLogAdmin(admin.ModelAdmin):
    list_display = ("vehicle", "service_date", "status", "total_cost")
    list_filter = ("status", "service_date")
    search_fields = ("vehicle__registration_number", "description")
    readonly_fields = ("created_at", "updated_at")
