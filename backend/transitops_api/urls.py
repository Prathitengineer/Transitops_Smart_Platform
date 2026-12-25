from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from accounts.views import MeView, UserViewSet
from drivers.views import DriverViewSet
from finance.views import ExpenseLogViewSet, FuelLogViewSet
from fleet.views import VehicleViewSet
from maintenance.views import MaintenanceLogViewSet
from reports.views import DashboardAPIView, VehicleReportAPIView
from trips.views import TripViewSet


router = DefaultRouter()
router.register("users", UserViewSet, basename="user")
router.register("vehicles", VehicleViewSet, basename="vehicle")
router.register("drivers", DriverViewSet, basename="driver")
router.register("trips", TripViewSet, basename="trip")
router.register("maintenance", MaintenanceLogViewSet, basename="maintenance")
router.register("fuel-logs", FuelLogViewSet, basename="fuel-log")
router.register("expense-logs", ExpenseLogViewSet, basename="expense-log")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/auth/me/", MeView.as_view(), name="me"),
    path("api/dashboard/", DashboardAPIView.as_view(), name="dashboard"),
    path("api/reports/vehicles/", VehicleReportAPIView.as_view(), name="vehicle-report"),
    path("api/ai/", include("ai_assistant.urls")),
    path("api/", include(router.urls)),
]
