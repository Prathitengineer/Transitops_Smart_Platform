from datetime import timedelta
from decimal import Decimal

from django.db.models import Sum
from django.utils import timezone

from drivers.choices import DriverStatus
from drivers.models import Driver
from finance.models import ExpenseLog, FuelLog
from fleet.choices import VehicleStatus
from fleet.models import Vehicle
from maintenance.choices import MaintenanceStatus
from maintenance.models import MaintenanceLog
from reports.metrics import dashboard_kpis, vehicle_report_queryset
from trips.choices import TripStatus
from trips.models import Trip


def _to_float(val) -> float:
    if val is None:
        return 0.0
    if isinstance(val, Decimal):
        return float(val)
    return float(val)


def build_live_snapshot() -> dict:
    """Collect sanitized, real-time operational data directly from the database."""
    today = timezone.localdate()
    warn_cutoff = today + timedelta(days=30)

    kpis_raw = dashboard_kpis()
    kpis = {
        key: _to_float(val) if isinstance(val, Decimal) else val
        for key, val in kpis_raw.items()
    }

    drivers_qs = Driver.objects.all().order_by("full_name")
    drivers = []
    for d in drivers_qs:
        drivers.append({
            "id": d.id,
            "full_name": d.full_name,
            "license_number": d.license_number,
            "license_category": d.license_category,
            "license_expiry_date": d.license_expiry_date.isoformat(),
            "safety_score": d.safety_score,
            "status": d.status,
            "is_dispatch_eligible": d.is_dispatch_eligible,
            "license_is_expired": d.license_is_expired,
            "expiring_soon": today <= d.license_expiry_date <= warn_cutoff,
        })

    vehicles_qs = Vehicle.objects.all().order_by("registration_number")
    vehicles = []
    for v in vehicles_qs:
        vehicles.append({
            "id": v.id,
            "registration_number": v.registration_number,
            "name": v.name,
            "vehicle_type": v.vehicle_type,
            "max_load_capacity_kg": _to_float(v.max_load_capacity_kg),
            "current_odometer_km": v.current_odometer_km,
            "region": v.region or "Unassigned",
            "status": v.status,
        })

    trips_qs = Trip.objects.select_related("vehicle", "driver").order_by("-created_at")[:25]
    trips = []
    for t in trips_qs:
        trips.append({
            "id": t.id,
            "trip_id": str(t.trip_id),
            "vehicle_label": f"{t.vehicle.registration_number} - {t.vehicle.name}",
            "driver_name": t.driver.full_name,
            "source": t.source,
            "destination": t.destination,
            "cargo_weight_kg": _to_float(t.cargo_weight_kg),
            "planned_distance_km": _to_float(t.planned_distance_km),
            "status": t.status,
        })

    maint_qs = MaintenanceLog.objects.select_related("vehicle").order_by("-service_date")[:20]
    maintenance = []
    for m in maint_qs:
        maintenance.append({
            "id": m.id,
            "vehicle_label": f"{m.vehicle.registration_number} - {m.vehicle.name}",
            "service_date": m.service_date.isoformat(),
            "description": m.description[:120],
            "total_cost": _to_float(m.total_cost),
            "status": m.status,
        })

    total_fuel_cost = _to_float(FuelLog.objects.aggregate(total=Sum("cost"))["total"])
    total_fuel_liters = _to_float(FuelLog.objects.aggregate(total=Sum("liters"))["total"])
    total_other_expense = _to_float(ExpenseLog.objects.aggregate(total=Sum("amount"))["total"])
    total_maintenance_cost = _to_float(MaintenanceLog.objects.aggregate(total=Sum("total_cost"))["total"])

    reports = []
    for r in vehicle_report_queryset():
        reports.append({
            "id": r.id,
            "registration_number": r.registration_number,
            "name": r.name,
            "status": r.status,
            "fuel_cost": _to_float(r.fuel_cost),
            "maintenance_cost": _to_float(r.maintenance_cost),
            "expense_cost": _to_float(r.expense_cost),
            "operational_cost": _to_float(r.operational_cost),
            "completed_trips": r.completed_trips,
            "fuel_efficiency": _to_float(r.fuel_efficiency) if r.fuel_efficiency is not None else None,
        })

    return {
        "kpis": kpis,
        "drivers": drivers,
        "vehicles": vehicles,
        "trips": trips,
        "maintenance": maintenance,
        "finance": {
            "total_fuel_cost": total_fuel_cost,
            "total_fuel_liters": total_fuel_liters,
            "total_other_expense": total_other_expense,
            "total_maintenance_cost": total_maintenance_cost,
            "total_operational_cost": total_fuel_cost + total_other_expense + total_maintenance_cost,
        },
        "vehicle_reports": reports,
        "status_counts": {
            "vehicles": {
                "available": sum(1 for v in vehicles if v["status"] == VehicleStatus.AVAILABLE),
                "on_trip": sum(1 for v in vehicles if v["status"] == VehicleStatus.ON_TRIP),
                "in_shop": sum(1 for v in vehicles if v["status"] == VehicleStatus.IN_SHOP),
                "retired": sum(1 for v in vehicles if v["status"] == VehicleStatus.RETIRED),
            },
            "drivers": {
                "available": sum(1 for d in drivers if d["status"] == DriverStatus.AVAILABLE),
                "on_trip": sum(1 for d in drivers if d["status"] == DriverStatus.ON_TRIP),
                "suspended": sum(1 for d in drivers if d["status"] == DriverStatus.SUSPENDED),
                "eligible": sum(1 for d in drivers if d["is_dispatch_eligible"]),
                "expired": sum(1 for d in drivers if d["license_is_expired"]),
            },
            "trips": {
                "draft": Trip.objects.filter(status=TripStatus.DRAFT).count(),
                "dispatched": Trip.objects.filter(status=TripStatus.DISPATCHED).count(),
                "completed": Trip.objects.filter(status=TripStatus.COMPLETED).count(),
                "cancelled": Trip.objects.filter(status=TripStatus.CANCELLED).count(),
            },
            "maintenance": {
                "open": MaintenanceLog.objects.filter(status=MaintenanceStatus.OPEN).count(),
                "closed": MaintenanceLog.objects.filter(status=MaintenanceStatus.CLOSED).count(),
            },
        },
    }


def format_snapshot_for_prompt(snapshot: dict) -> str:
    """Create a concise, token-efficient summary of live DB records for Ollama."""
    k = snapshot["kpis"]
    sc = snapshot["status_counts"]
    fin = snapshot["finance"]

    lines = [
        "=== LIVE TRANSITOPS DATA ===",
        (
            f"KPIs: available_vehicles={k['available_vehicles']}, active_vehicles={k['active_vehicles']}, "
            f"in_maintenance={k['vehicles_in_maintenance']}, active_trips={k['active_trips']}, "
            f"pending_trips={k['pending_trips']}, drivers_on_duty={k['drivers_on_duty']}, "
            f"fleet_utilization={k['fleet_utilization_percent']}%"
        ),
        (
            f"Finance Totals (INR): fuel=₹{fin['total_fuel_cost']:.2f} ({fin['total_fuel_liters']:.1f}L), "
            f"maintenance=₹{fin['total_maintenance_cost']:.2f}, other_expenses=₹{fin['total_other_expense']:.2f}, "
            f"total_operational=₹{fin['total_operational_cost']:.2f}"
        ),
        f"Vehicle Counts: {sc['vehicles']} | Driver Counts: {sc['drivers']} | Trip Counts: {sc['trips']}",
        "",
        "Drivers (max 25):",
    ]
    for d in snapshot["drivers"][:25]:
        lines.append(
            f"- [ID:{d['id']}] {d['full_name']} | License:{d['license_number']} (Cat {d['license_category']}, "
            f"Exp {d['license_expiry_date']}) | Status:{d['status']} | Eligible:{d['is_dispatch_eligible']} | "
            f"Safety:{d['safety_score']}/100 | Link: #/drivers?highlight={d['id']}"
        )

    lines.append("\nVehicles (max 25):")
    for v in snapshot["vehicles"][:25]:
        lines.append(
            f"- [ID:{v['id']}] {v['registration_number']} ({v['name']}, {v['vehicle_type']}) | "
            f"Status:{v['status']} | Cap:{v['max_load_capacity_kg']}kg | Odo:{v['current_odometer_km']}km | "
            f"Region:{v['region']} | Link: #/fleet?highlight={v['id']}"
        )

    lines.append("\nRecent Trips (max 15):")
    for t in snapshot["trips"][:15]:
        lines.append(
            f"- [ID:{t['id']}] {t['vehicle_label']} / {t['driver_name']} | {t['source']} -> {t['destination']} | "
            f"Cargo:{t['cargo_weight_kg']}kg | Status:{t['status']} | Link: #/trips?highlight={t['id']}"
        )

    lines.append("\nRecent Maintenance (max 10):")
    for m in snapshot["maintenance"][:10]:
        lines.append(
            f"- [ID:{m['id']}] {m['vehicle_label']} | {m['service_date']} | ₹{m['total_cost']} | "
            f"Status:{m['status']} | {m['description']} | Link: #/maintenance"
        )

    lines.append("\nVehicle Cost Report:")
    for r in snapshot["vehicle_reports"][:15]:
        eff = f"{r['fuel_efficiency']:.1f} km/L" if r["fuel_efficiency"] is not None else "N/A"
        lines.append(
            f"- {r['registration_number']} ({r['status']}): Fuel=₹{r['fuel_cost']:.0f}, "
            f"Maint=₹{r['maintenance_cost']:.0f}, Other=₹{r['expense_cost']:.0f}, "
            f"Total=₹{r['operational_cost']:.0f}, Trips={r['completed_trips']}, Eff={eff}"
        )

    lines.append(
        "\nApp Pages: Dashboard=#/dashboard, Fleet=#/fleet, Drivers=#/drivers, "
        "Trips=#/trips, Maintenance=#/maintenance, Fuel & Expenses=#/finance, Reports=#/reports"
    )
    return "\n".join(lines)


def extract_relevant_links(message: str, snapshot: dict) -> list[dict]:
    """Generate 100% verified clickable TransitOps UI links matching user intent."""
    q = (message or "").lower()
    links = []
    seen_urls = set()

    def add_link(label: str, url: str, badge: str = "Open"):
        if url not in seen_urls:
            seen_urls.add(url)
            links.append({"label": label, "url": url, "badge": badge})

    wants_driver = any(w in q for w in ("driver", "drivers", "license", "safety", "suspend"))
    wants_vehicle = any(w in q for w in ("vehicle", "vehicles", "fleet", "truck", "van", "car"))
    wants_trip = any(w in q for w in ("trip", "trips", "dispatch", "route", "cargo"))
    wants_maint = any(w in q for w in ("maintenance", "shop", "repair", "service"))
    wants_finance = any(w in q for w in ("fuel", "expense", "cost", "money", "spend", "finance"))
    wants_report = any(w in q for w in ("report", "csv", "efficiency", "roi", "analytics"))
    wants_available = "available" in q or "eligible" in q or "free" in q or "ready" in q
    wants_suspended = "suspend" in q
    wants_expired = "expir" in q

    if wants_driver:
        target_drivers = snapshot["drivers"]
        if wants_available:
            target_drivers = [d for d in target_drivers if d["is_dispatch_eligible"]]
            add_link("All Eligible / Available Drivers", "#/drivers?status=available", f"{len(target_drivers)}")
        elif wants_suspended:
            target_drivers = [d for d in target_drivers if d["status"] == DriverStatus.SUSPENDED]
            add_link("Suspended Drivers", "#/drivers?status=suspended", f"{len(target_drivers)}")
        elif wants_expired:
            target_drivers = [d for d in target_drivers if d["license_is_expired"] or d["expiring_soon"]]
            add_link("Driver Management", "#/drivers", "Review")
        else:
            add_link("Open Driver Management", "#/drivers", f"{len(target_drivers)} total")

        for d in target_drivers[:8]:
            status_label = d["status"].replace("_", " ").title()
            if d["license_is_expired"]:
                status_label = "License Expired"
            add_link(
                f"{d['full_name']} ({d['license_number']})",
                f"#/drivers?highlight={d['id']}",
                status_label,
            )

    if wants_vehicle:
        target_vehicles = snapshot["vehicles"]
        if wants_available:
            target_vehicles = [v for v in target_vehicles if v["status"] == VehicleStatus.AVAILABLE]
            add_link("Available Vehicles Filter", "#/fleet?status=available", f"{len(target_vehicles)}")
        elif "shop" in q or "maintenance" in q:
            target_vehicles = [v for v in target_vehicles if v["status"] == VehicleStatus.IN_SHOP]
            add_link("Vehicles In Shop", "#/fleet?status=in_shop", f"{len(target_vehicles)}")
        else:
            add_link("Open Fleet Registry", "#/fleet", f"{len(target_vehicles)} total")

        for v in target_vehicles[:8]:
            add_link(
                f"{v['registration_number']} — {v['name']}",
                f"#/fleet?highlight={v['id']}",
                v["status"].replace("_", " ").title(),
            )

    if wants_trip:
        target_trips = snapshot["trips"]
        if "active" in q or "dispatched" in q:
            target_trips = [t for t in target_trips if t["status"] == TripStatus.DISPATCHED]
            add_link("Active Dispatched Trips", "#/trips?status=dispatched", f"{len(target_trips)}")
        elif "pending" in q or "draft" in q:
            target_trips = [t for t in target_trips if t["status"] == TripStatus.DRAFT]
            add_link("Pending Draft Trips", "#/trips?status=draft", f"{len(target_trips)}")
        else:
            add_link("Open Trip Dispatch", "#/trips", f"{len(target_trips)} recent")

        for t in target_trips[:5]:
            add_link(
                f"{t['vehicle_label']} ({t['source']} → {t['destination']})",
                f"#/trips?highlight={t['id']}",
                t["status"].title(),
            )

    if wants_maint:
        add_link("Open Maintenance Logs", "#/maintenance", f"{snapshot['status_counts']['maintenance']['open']} open")

    if wants_finance:
        add_link("Open Fuel & Expenses", "#/finance", "Ledger")

    if wants_report:
        add_link("Open Vehicle Reports & CSV", "#/reports", "Reports")

    if not links:
        add_link("Operations Dashboard", "#/dashboard", "Live KPIs")

    return links[:10]


def build_dashboard_charts(message: str, snapshot: dict) -> list[dict]:
    """Build live-data dashboard chart/image specs when user requests visuals or analytics."""
    q = (message or "").lower()
    visual_triggers = (
        "dashboard", "image", "chart", "graph", "visual", "design", "plot", "diagram", "analytics"
    )
    if not any(word in q for word in visual_triggers):
        return []

    charts = []
    sc = snapshot["status_counts"]
    k = snapshot["kpis"]
    fin = snapshot["finance"]

    wants_driver = any(w in q for w in ("driver", "safety", "license"))
    wants_cost = any(w in q for w in ("cost", "fuel", "expense", "finance", "spend", "money", "maintenance"))
    wants_fleet = any(w in q for w in ("fleet", "vehicle", "trip", "status", "utilization"))
    wants_overview = any(w in q for w in ("overview", "executive", "kpi", "all", "summary", "different"))

    if wants_overview or (not wants_driver and not wants_cost):
        charts.append({
            "type": "kpi_overview",
            "title": "TransitOps Executive Fleet Dashboard",
            "subtitle": "Live operational KPIs & utilization snapshot",
            "utilization": k["fleet_utilization_percent"],
            "metrics": [
                {"label": "Available Vehicles", "value": k["available_vehicles"], "tone": "green"},
                {"label": "Active Vehicles", "value": k["active_vehicles"], "tone": "blue"},
                {"label": "In Maintenance", "value": k["vehicles_in_maintenance"], "tone": "yellow"},
                {"label": "Active Trips", "value": k["active_trips"], "tone": "blue"},
                {"label": "Pending Trips", "value": k["pending_trips"], "tone": "yellow"},
                {"label": "Drivers On Duty", "value": k["drivers_on_duty"], "tone": "green"},
            ],
            "link": "#/dashboard",
        })

    if wants_fleet or (not wants_driver and not wants_cost):
        charts.append({
            "type": "fleet_donut",
            "title": "Fleet & Trip Status Distribution",
            "subtitle": "Real-time asset readiness & dispatch workload",
            "vehicle_series": [
                {"label": "Available", "value": sc["vehicles"]["available"], "color": "#10b981"},
                {"label": "On Trip", "value": sc["vehicles"]["on_trip"], "color": "#3b82f6"},
                {"label": "In Shop", "value": sc["vehicles"]["in_shop"], "color": "#f59e0b"},
                {"label": "Retired", "value": sc["vehicles"]["retired"], "color": "#64748b"},
            ],
            "trip_series": [
                {"label": "Dispatched", "value": sc["trips"]["dispatched"], "color": "#3b82f6"},
                {"label": "Draft", "value": sc["trips"]["draft"], "color": "#f59e0b"},
                {"label": "Completed", "value": sc["trips"]["completed"], "color": "#10b981"},
                {"label": "Cancelled", "value": sc["trips"]["cancelled"], "color": "#ef4444"},
            ],
            "link": "#/fleet",
        })

    if wants_cost or wants_overview or "different" in q:
        charts.append({
            "type": "vehicle_costs",
            "title": "Vehicle Operational Cost Breakdown (INR)",
            "subtitle": f"Total Operational Spend: ₹{fin['total_operational_cost']:,.0f}",
            "totals": fin,
            "items": [
                {
                    "label": r["registration_number"],
                    "name": r["name"],
                    "fuel": r["fuel_cost"],
                    "maintenance": r["maintenance_cost"],
                    "expense": r["expense_cost"],
                    "total": r["operational_cost"],
                    "efficiency": r["fuel_efficiency"],
                }
                for r in snapshot["vehicle_reports"][:8]
            ],
            "link": "#/reports",
        })

    if wants_driver or wants_overview or "different" in q:
        charts.append({
            "type": "driver_compliance",
            "title": "Driver Safety & Compliance Readiness",
            "subtitle": f"{sc['drivers']['eligible']} dispatch-eligible · {sc['drivers']['expired']} expired",
            "summary": sc["drivers"],
            "drivers": [
                {
                    "name": d["full_name"],
                    "license": d["license_number"],
                    "score": d["safety_score"],
                    "status": d["status"],
                    "eligible": d["is_dispatch_eligible"],
                }
                for d in snapshot["drivers"][:8]
            ],
            "link": "#/drivers",
        })

    return charts[:3]
