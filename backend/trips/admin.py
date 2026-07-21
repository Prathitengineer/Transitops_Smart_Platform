from django.contrib import admin

from .models import Trip


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ("trip_id", "vehicle", "driver", "source", "destination", "status", "created_at")
    list_filter = ("status", "vehicle", "driver")
    search_fields = ("trip_id", "source", "destination", "vehicle__registration_number", "driver__full_name")
    readonly_fields = ("trip_id", "status", "start_time", "end_time", "created_at", "updated_at")
