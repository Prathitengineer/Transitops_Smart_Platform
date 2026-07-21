from rest_framework import viewsets

from accounts.permissions import IsFinancialAnalystOrReadOnly
from .models import ExpenseLog, FuelLog
from .serializers import ExpenseLogSerializer, FuelLogSerializer


class FuelLogViewSet(viewsets.ModelViewSet):
    queryset = FuelLog.objects.select_related("vehicle", "trip").all()
    serializer_class = FuelLogSerializer
    permission_classes = [IsFinancialAnalystOrReadOnly]
    filterset_fields = ["vehicle", "trip", "date"]
    search_fields = ["vehicle__registration_number"]
    ordering_fields = ["date", "cost", "liters"]


class ExpenseLogViewSet(viewsets.ModelViewSet):
    queryset = ExpenseLog.objects.select_related("vehicle", "trip").all()
    serializer_class = ExpenseLogSerializer
    permission_classes = [IsFinancialAnalystOrReadOnly]
    filterset_fields = ["vehicle", "trip", "expense_type", "date"]
    search_fields = ["vehicle__registration_number", "notes"]
    ordering_fields = ["date", "amount", "expense_type"]
