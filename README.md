# TransitOps Smart Platform

TransitOps is a Django REST Framework plus React implementation of the smart transport operations platform. The backend exposes the operational API. The frontend is a separate React user interface that consumes the API with JWT authentication.

## Project Layout

```text
transitops_smart_platform/
  backend/      Django + DRF API
  frontend/     React + Vite user interface
  requirements.txt
```

## Backend Setup

Use the existing virtual environment:

```powershell
cd C:\Users\prath\work_python\python\Django_projects\transitops_smart_platform\backend
C:\Users\prath\work_python\python\Django_projects\e_commerce_venv\Scripts\python.exe manage.py migrate
C:\Users\prath\work_python\python\Django_projects\e_commerce_venv\Scripts\python.exe manage.py seed_demo
C:\Users\prath\work_python\python\Django_projects\e_commerce_venv\Scripts\python.exe manage.py runserver
```

Demo users:

| Email | Password | Role |
|---|---|---|
| admin@admin.com | admin | admin |
| fleet@example.com | TransitOps@123 | Fleet Manager |
| driver@example.com | TransitOps@123 | Driver |
| safety@example.com | TransitOps@123 | Safety Officer |
| finance@example.com | TransitOps@123 | Financial Analyst |

## Frontend Setup

```powershell
cd C:\Users\prath\work_python\python\Django_projects\transitops_smart_platform\frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

## Current MVP Features

- JWT login and current-user endpoint
- Role seed command and demo seed command
- Vehicle registry API
- Driver compliance API
- Trip draft, dispatch, complete, and cancel API actions
- Maintenance open and close API actions
- Fuel and expense log APIs
- Dashboard KPI endpoint
- Vehicle report endpoint
- React operations workspace using the API

## Core Lifecycle

1. Login as Fleet Manager.
2. Add or use a vehicle.
3. Add or use an eligible driver.
4. Create a draft trip.
5. Dispatch the trip. Vehicle and driver become `on_trip`.
6. Complete the trip. Vehicle and driver return to `available`, odometer is updated, and a fuel log is created.
7. Open maintenance. Vehicle becomes `in_shop` and disappears from available dispatch lists.
8. Close maintenance. Vehicle returns to `available`.
