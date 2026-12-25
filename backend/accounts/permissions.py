from rest_framework.permissions import SAFE_METHODS, BasePermission


FLEET_MANAGER = "Fleet Manager"
DRIVER = "Driver"
SAFETY_OFFICER = "Safety Officer"
FINANCIAL_ANALYST = "Financial Analyst"


def user_role(user):
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return "Superuser"
    group = user.groups.first()
    return group.name if group else None


class IsFleetManagerOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.user.is_superuser or request.method in SAFE_METHODS:
            return True
        return user_role(request.user) == FLEET_MANAGER


class IsSafetyOfficerOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.user.is_superuser or request.method in SAFE_METHODS:
            return True
        return user_role(request.user) == SAFETY_OFFICER


class IsFinancialAnalystOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.user.is_superuser or request.method in SAFE_METHODS:
            return True
        return user_role(request.user) == FINANCIAL_ANALYST


class IsManagerOrAnalyst(BasePermission):
    def has_permission(self, request, view):
        role = user_role(request.user)
        return request.user.is_superuser or role in {FLEET_MANAGER, FINANCIAL_ANALYST}


class IsAdminOrFleetManager(BasePermission):
    """Allow access exclusively to Superusers (Admin) and Fleet Managers."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return bool(request.user.is_superuser or user_role(request.user) == FLEET_MANAGER)
