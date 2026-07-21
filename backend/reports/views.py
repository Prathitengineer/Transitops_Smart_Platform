from rest_framework import generics, response, views

from accounts.permissions import IsManagerOrAnalyst
from .metrics import dashboard_kpis, vehicle_report_queryset
from .serializers import DashboardSerializer, VehicleReportSerializer


class DashboardAPIView(views.APIView):
    def get(self, request):
        serializer = DashboardSerializer(dashboard_kpis())
        return response.Response(serializer.data)


class VehicleReportAPIView(generics.ListAPIView):
    serializer_class = VehicleReportSerializer
    permission_classes = [IsManagerOrAnalyst]

    def get_queryset(self):
        queryset = vehicle_report_queryset()
        status = self.request.query_params.get("status")
        vehicle_type = self.request.query_params.get("vehicle_type")
        region = self.request.query_params.get("region")
        search = self.request.query_params.get("search")
        if status:
            queryset = queryset.filter(status=status)
        if vehicle_type:
            queryset = queryset.filter(vehicle_type=vehicle_type)
        if region:
            queryset = queryset.filter(region__icontains=region)
        if search:
            queryset = queryset.filter(registration_number__icontains=search)
        return queryset
