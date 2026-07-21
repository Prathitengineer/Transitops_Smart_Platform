from django.contrib import admin

from .models import ExpenseLog, FuelLog


@admin.register(FuelLog)
class FuelLogAdmin(admin.ModelAdmin):
    list_display = ("vehicle", "trip", "liters", "cost", "date")
    list_filter = ("date", "vehicle")
    search_fields = ("vehicle__registration_number",)


@admin.register(ExpenseLog)
class ExpenseLogAdmin(admin.ModelAdmin):
    list_display = ("vehicle", "trip", "expense_type", "amount", "date")
    list_filter = ("expense_type", "date", "vehicle")
    search_fields = ("vehicle__registration_number", "notes")
