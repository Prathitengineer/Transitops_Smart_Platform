# TransitOps — Smart Transport Operations Platform

[![Django](https://img.shields.io/badge/Django-6.0.5-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![Django REST Framework](https://img.shields.io/badge/DRF-3.17.1-red?logo=django)](https://www.django-rest-framework.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.4.6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![SimpleJWT](https://img.shields.io/badge/Auth-SimpleJWT_5.5-orange)](https://django-rest-framework-simplejwt.readthedocs.io/)
[![License](https://img.shields.io/badge/License-Proprietary-blue.svg)](#)

> **TransitOps** is an end-to-end, enterprise-grade transport and fleet operations management SaaS platform. It digitizes and automates vehicle registries, driver compliance, trip dispatching, preventive maintenance, fuel/expense tracking, and real-time operational analytics while strictly enforcing business rules and preventing costly logistical errors before they happen.

---

## 📌 Table of Contents

- [Business Problem & Solution](#-business-problem--solution)
- [Key Features & Capabilities](#-key-features--capabilities)
- [Technology Stack](#-technology-stack)
- [System Architecture & Lifecycle Flow](#-system-architecture--lifecycle-flow)
- [Role-Based Access Control (RBAC)](#-role-based-access-control-rbac)
- [Mandatory Business Rules](#-mandatory-business-rules)
- [Project Directory Structure](#-project-directory-structure)
- [Installation & Setup Guide](#-installation--setup-guide)
  - [Prerequisites](#prerequisites)
  - [Backend Setup (Django + DRF)](#backend-setup-django--drf)
  - [Frontend Setup (React + Vite)](#frontend-setup-react--vite)
- [Demo Credentials](#-demo-credentials)
- [REST API Endpoints Reference](#-rest-api-endpoints-reference)
- [Coding Standards & Architectural Highlights](#-coding-standards--architectural-highlights)

---

## 🏢 Business Problem & Solution

### The Challenge
Many logistics and transport businesses manage daily operations using disconnected spreadsheets, manual paper logbooks, phone calls, and instant messaging. This leads to:
* **Overlapping Bookings:** Vehicles and drivers double-booked across trips.
* **Compliance Risks:** Unlicensed, expired-license, or suspended drivers operating on the road.
* **Safety Violations:** Overloaded vehicles exceeding structural gross weight limits.
* **Unplanned Downtime:** Vehicles under maintenance accidentally dispatched.
* **Financial Leakage:** Untracked fuel usage, unrecorded toll and repair costs, and absent per-vehicle ROI visibility.

### The TransitOps Solution
TransitOps replaces disconnected tools with a centralized, **rule-enforcing platform**. Rather than being a simple passive database, TransitOps acts as an active **operational state machine** that validates every action against strict business constraints, coordinates asset status automatically, and provides real-time financial and operational visibility.

---

## 🚀 Key Features & Capabilities

### 1. Public SaaS Showcase
* **Home Page:** High-converting landing page with value proposition, interactive feature cards, and calls to action.
* **About Us:** Company mission, operational stats (500+ fleets, 50k+ trips, ₹12Cr+ saved), and executive team.
* **Services & Pricing:** Transparent tiered SaaS subscription models (Starter, Professional, Enterprise) and support offerings.

### 2. Authentication & Profile Management
* **JWT Authentication:** Stateless, secure JSON Web Token authentication with auto-refresh handling.
* **Role-Gated Interface:** Dynamic UI navigation rendering strictly tailored to the authenticated user's assigned role.
* **Profile Management:** In-app personal profile updating (First Name, Last Name, Phone Number) with live avatar rendering.

### 3. Real-Time Operational Dashboard
* **Instant KPIs:** Available Vehicles, Active Vehicles (On Trip), In-Maintenance (In Shop), Active Trips, Pending Trips, Drivers on Duty, and Fleet Utilization percentage.
* **Compliance Alarms:** Proactive license expiry warning banner highlighting drivers requiring urgent renewal.
* **Status Distribution:** Visual breakdowns of fleet readiness and dispatch workloads.

### 4. Fleet Asset Registry
* Master catalog tracking **Registration Number (Unique)**, Model Name, Vehicle Type (Heavy Truck, Cargo Van, Pickup, Motorcycle, Trailer), Max Payload Capacity (kg), Current Odometer (km), Region, and Acquisition Cost.
* Explicit status lifecycle: `Available` ➔ `On Trip` ➔ `In Shop` ➔ `Retired`.
* **Retirement Safety:** Safe soft-retirement mechanism preserving historical trip and financial audit trails.

### 5. Driver Compliance Management
* Comprehensive driver records: Full Name, License Number (Unique), Category (A, B, C, D, E), Expiry Date, Contact Number, Safety Score (0–100), and Status (`Available`, `On Trip`, `Suspended`).
* **License Eligibility Validation:** Automatic calculation checking validity against current date. Expired or suspended drivers are prevented from dispatch.
* **Disciplinary Controls:** One-click Safety Officer actions to `Suspend` and `Reinstate` drivers.

### 6. Smart Trip Dispatching
* Lifecycle stages: `Draft` ➔ `Dispatched` ➔ `Completed` ➔ `Cancelled`.
* **Pre-Dispatch Validation:** Prevents assigning non-available vehicles, expired/suspended drivers, or cargo exceeding vehicle weight capacity.
* **Automatic Status Synchronization:** Dispatching automatically transitions vehicle and driver to `On Trip`; completing or cancelling restores them to `Available`.
* **Trip Completion Modal:** Captures final odometer reading, fuel consumed in liters, and fuel cost, updating the vehicle's odometer and automatically creating a linked fuel expense record.

### 7. Preventive Maintenance Workflow
* Service log recording vehicle, service date, description, and total cost.
* **Dispatch Lockout:** Logging a vehicle into maintenance immediately switches its status to `In Shop`, instantly removing it from dispatch selection pools.
* **Maintenance Closure:** Closing the log automatically returns the vehicle to `Available` status.

### 8. Fuel & Expense Accounting
* Comprehensive ledger of fuel consumption and incidental expenses (Tolls, Parking, Fines, Repairs).
* Automated aggregation of total operational costs per vehicle (`Fuel Cost + Maintenance Cost + Other Expenses`).

### 9. Analytics, Reports & CSV Export
* Consolidated per-vehicle report table showing status, total fuel expense, maintenance expenditure, incidental costs, total operational cost, and calculated **Fuel Efficiency (km/L)**.
* Client-side **CSV Data Export** for offline reporting, audits, and spreadsheet integration.

### 10. Modern UX & Responsive Design
* **Glassmorphism Design System:** Custom-engineered CSS tokens, gradients, and micro-interactions.
* **Dark & Light Mode:** Persistent theme toggle stored in `localStorage`.
* **Mobile-First Responsive Layout:** Adaptive navigation drawer, collapsible sidebar, responsive forms, and tap-optimized button hit areas across mobile, tablet, and desktop screens.

---

## 🛠 Technology Stack

### Backend
| Technology | Version | Description |
|---|---|---|
| **Python** | 3.10+ | Primary backend programming language |
| **Django** | 6.0.5 | High-level web framework and ORM |
| **Django REST Framework** | 3.17.1 | Toolkit for building robust REST APIs |
| **djangorestframework-simplejwt** | 5.5.1 | JSON Web Token (JWT) authentication |
| **django-cors-headers** | 4.9.0 | Cross-Origin Resource Sharing middleware |
| **django-filter** | 25.2 | Dynamic declarative query filtering |
| **SQLite3 / PostgreSQL** | — | Relational database storage (PostgreSQL configured via `.env`) |

### Frontend
| Technology | Version | Description |
|---|---|---|
| **React** | 19.3.1 | Declarative component UI library |
| **Vite** | 8.4.6 | Ultra-fast build tool and local dev server |
| **Vanilla CSS3** | — | Bespoke responsive design system with CSS custom properties |
| **Google Fonts (Inter)** | — | Modern, legible typography |

---

## 🏗 System Architecture & Lifecycle Flow

```mermaid
graph TD
    subgraph Frontend [Client - React 19 SPA]
        PublicPages[Home / About / Services]
        Auth[Login & JWT Storage]
        Workspace[Role-Gated Workspace]
        Workspace --> Dashboard[Live KPI Dashboard]
        Workspace --> Fleet[Fleet Registry]
        Workspace --> Drivers[Driver Compliance]
        Workspace --> Trips[Trip Dispatcher]
        Workspace --> Maintenance[Maintenance Logs]
        Workspace --> Finance[Fuel & Expense Ledger]
        Workspace --> Reports[Analytics & CSV Export]
        Workspace --> Profile[Profile Management]
    end

    subgraph Backend [Django REST Framework API]
        JWTAuth[SimpleJWT Handler]
        APIViews[ModelViewSets & Generic Views]
        Permissions[RBAC Permission Classes]
        BusinessLogic[Model Methods & Signal Automations]
    end

    subgraph Database [Relational DB]
        UsersTable[(Users & Roles)]
        FleetTable[(Vehicles)]
        DriversTable[(Drivers)]
        TripsTable[(Trips)]
        MaintenanceTable[(Maintenance Logs)]
        FinanceTable[(Fuel & Expense Logs)]
    end

    Frontend -- "Bearer <JWT>" --> Backend
    JWTAuth --> Permissions
    Permissions --> APIViews
    APIViews --> BusinessLogic
    BusinessLogic --> Database
```

### Operational Lifecycle State Machine
```text
[Vehicle: Available] + [Driver: Available (Valid License)]
                     │
         Fleet Manager Creates Trip (Cargo <= Max Load)
                     │
                 [DISPATCH]
                     ├──> Vehicle Status: "On Trip"
                     └──> Driver Status: "On Trip"
                             │
            Trip Completed (Final Odometer + Fuel Logged)
                             ├──> Vehicle Status: "Available"
                             ├──> Driver Status: "Available"
                             ├──> Vehicle Odometer Updated
                             └──> Fuel Log Auto-Created
```

---

## 🔐 Role-Based Access Control (RBAC)

TransitOps enforces access control at both the **API endpoint layer** (DRF Permissions) and the **User Interface layer** (Conditional Navigation & Component Gates):

| Feature / Action | Superuser | Fleet Manager | Safety Officer | Financial Analyst | Driver |
|---|:---:|:---:|:---:|:---:|:---:|
| **Dashboard KPIs** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **View Fleet Vehicles** | ✅ | ✅ | Read Only | Read Only | Read Only |
| **Add / Retire Vehicles** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **View Drivers List** | ✅ | Read Only | ✅ | Read Only | Read Only |
| **Add / Suspend / Reinstate Drivers** | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Create & Dispatch Trips** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Complete Assigned Trips** | ✅ | ✅ | ❌ | ❌ | Assigned Only |
| **Open / Close Maintenance** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **View Fuel & Expense Logs** | ✅ | ✅ | Read Only | ✅ | Assigned Only |
| **Vehicle Analytics & CSV Export** | ✅ | ✅ | Read Only | ✅ | ❌ |
| **Edit Personal Profile** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Django Admin Access (`/admin`)**| ✅ | ❌ | ❌ | ❌ | ❌ |

---

## ⚖️ Mandatory Business Rules

The platform programmatically enforces the following non-negotiable operational constraints:

1. **Unique Identity:** Vehicle registration numbers and driver license numbers must be globally unique.
2. **License Validity Enforcement:** Drivers with expired licenses or `Suspended` status are strictly disqualified from dispatch selection pools.
3. **Dispatch Availability:** Vehicles marked `In Shop`, `Retired`, or `On Trip` cannot be assigned to new trips.
4. **No Double Booking:** Neither a driver nor a vehicle currently marked `On Trip` can be assigned to another active trip.
5. **Cargo Weight Ceiling:** The trip's cargo weight cannot exceed the selected vehicle's rated `max_load_capacity_kg`.
6. **Automatic State Locking:** Dispatching a trip atomically updates both the vehicle and the driver status to `On Trip`.
7. **Monotonic Odometer:** Trip completion requires a `final_odometer_km` reading greater than or equal to the vehicle's current odometer.
8. **Automated Expense Accounting:** Completing a trip automatically creates an associated `FuelLog` entry linked to the vehicle and updates cumulative expenses.
9. **Maintenance Isolation:** Creating an active maintenance record sets the vehicle's status to `In Shop`. Dispatch lists immediately filter it out. Closing maintenance returns the vehicle to `Available` (unless retired).
10. **Historical Audit Preservation:** Completed trips, retired vehicles, and closed maintenance logs cannot be hard-deleted, maintaining full regulatory compliance and audit history.

---

## 📂 Project Directory Structure

```text
transitops_smart_platform/
├── backend/
│   ├── manage.py                          # Django management script
│   ├── db.sqlite3                         # Local SQLite database
│   ├── create_admin.py                    # Superuser bootstrap script
│   ├── transitops_api/                    # Root configuration
│   │   ├── __init__.py
│   │   ├── settings.py                    # App settings, JWT config, CORS
│   │   ├── urls.py                        # Central URL dispatcher & API router
│   │   ├── wsgi.py
│   │   └── asgi.py
│   ├── accounts/                          # Custom User, Auth & Roles
│   │   ├── models.py                      # Custom User model (email, phone, role)
│   │   ├── permissions.py                 # DRF RBAC permission classes
│   │   ├── serializers.py                 # User & profile serializers
│   │   ├── views.py                       # MeView (profile updates) & UserViewSet
│   │   └── management/commands/
│   │       ├── seed_roles.py              # Seeds 4 operational groups
│   │       └── seed_demo.py               # Seeds full demo dataset
│   ├── fleet/                             # Vehicle assets management
│   │   ├── models.py                      # Vehicle model & lifecycle methods
│   │   ├── choices.py                     # VehicleType, VehicleStatus
│   │   ├── serializers.py                 # Vehicle serializers
│   │   └── views.py                       # Vehicle CRUD & retire actions
│   ├── drivers/                           # Driver compliance & safety
│   │   ├── models.py                      # Driver profile & license validations
│   │   ├── choices.py                     # LicenseCategory, DriverStatus
│   │   ├── serializers.py                 # Driver serializers
│   │   └── views.py                       # Driver CRUD & suspend/reinstate
│   ├── trips/                             # Trip planning & dispatch lifecycle
│   │   ├── models.py                      # Trip model, status machine & validations
│   │   ├── choices.py                     # TripStatus (Draft/Dispatched/etc.)
│   │   ├── serializers.py                 # Trip serializers
│   │   └── views.py                       # Dispatch, complete & cancel endpoints
│   ├── maintenance/                       # Preventive service management
│   │   ├── models.py                      # MaintenanceLog & status triggers
│   │   ├── choices.py                     # MaintenanceStatus (Open/Closed)
│   │   ├── serializers.py                 # Maintenance serializers
│   │   └── views.py                       # Maintenance CRUD & close action
│   ├── finance/                           # Fuel and operational expenditures
│   │   ├── models.py                      # FuelLog and ExpenseLog models
│   │   ├── choices.py                     # ExpenseType (Toll, Fine, Parking, etc.)
│   │   ├── serializers.py                 # Finance serializers
│   │   └── views.py                       # Ledger API views
│   ├── reports/                           # Analytical calculations
│   │   ├── metrics.py                     # Business metric calculators (ROI, Efficiency)
│   │   ├── serializers.py                 # Aggregated report serializers
│   │   └── views.py                       # Dashboard & Vehicle report API endpoints
│   └── core/                              # Base models & shared utilities
│       └── models.py                      # TimeStampedModel base
├── frontend/
│   ├── index.html                         # HTML5 entry with Google Fonts
│   ├── package.json                       # Node.js dependencies & scripts
│   ├── vite.config.js                     # Vite dev server configuration
│   └── src/
│       ├── main.jsx                       # Complete React SPA implementation
│       └── styles.css                     # Custom design system & responsive styling
├── requirements.txt                       # Python dependencies
├── PROJECT_FLOW_AND_SOFTWARE_IDEA.md      # Detailed functional design & flow spec
└── README.md                              # Main documentation (this file)
```

---

## ⚙️ Installation & Setup Guide

### Prerequisites
* **Python:** 3.10, 3.11, or 3.12 installed
* **PostgreSQL:** 14+ (`psql`) installed and running
* **Node.js:** v22.12+ and **npm:** 10+ installed
* **PowerShell / Bash / Terminal**

---

### PostgreSQL & Environment Setup (`.env`)

1. Create the PostgreSQL database using `psql`:
   ```sql
   CREATE DATABASE transitops_db;
   ```
   Or directly from PowerShell:
   ```powershell
   psql -U postgres -c "CREATE DATABASE transitops_db;"
   ```

2. Configure `.env` in the project root (`transitops_smart_platform/.env`) with your PostgreSQL credentials (copy from `.env.example` if needed):
   ```dotenv
   DB_ENGINE=django.db.backends.postgresql
   DB_NAME=transitops_db
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   DB_HOST=127.0.0.1
   DB_PORT=5432
   ```

---

### Backend Setup (Django + DRF)

1. Open your terminal and navigate to the `backend/` directory:
   ```powershell
   cd C:\Users\prath\work_python\python\Django_projects\transitops_smart_platform\backend
   ```

2. Activate the Python virtual environment:
   ```powershell
   # Using the designated project virtual environment:
   C:\Users\prath\work_python\python\Django_projects\e_commerce_venv\Scripts\Activate.ps1
   ```

3. Install required Python packages (if not already installed):
   ```powershell
   pip install -r ..\requirements.txt
   ```

4. Apply database migrations:
   ```powershell
   python manage.py migrate
   ```

5. Seed user roles and demo operational records:
   ```powershell
   python manage.py seed_demo
   ```

6. *(Optional)* Create or verify the administrative superuser:
   ```powershell
   python create_admin.py
   ```

7. Launch the Django development server on port `8000`:
   ```powershell
   python manage.py runserver 127.0.0.1:8000
   ```
   * The API will be available at: `http://127.0.0.1:8000/api/`
   * The Django Admin will be available at: `http://127.0.0.1:8000/admin/`

---

### Frontend Setup (React + Vite)

1. Open a second terminal window and navigate to the `frontend/` directory:
   ```powershell
   cd C:\Users\prath\work_python\python\Django_projects\transitops_smart_platform\frontend
   ```

2. Install Node modules:
   ```powershell
   npm install
   ```

3. Launch the Vite development server:
   ```powershell
   npm run dev
   ```

4. Open your browser and navigate to:
   ```text
   http://127.0.0.1:5173/
   ```

---

## 🔑 Demo Credentials

All seeded user accounts share the standard development password: `TransitOps@123`  
The administrative superuser uses: `admin123`

| Role | Email | Password | Primary Purpose |
|---|---|---|---|
| **Superuser / Admin** | `admin@transitops.com` | `admin123` | Full access, user management, Django Admin |
| **Fleet Manager** | `fleet@example.com` | `TransitOps@123` | Vehicle CRUD, dispatching, maintenance scheduling |
| **Safety Officer** | `safety@example.com` | `TransitOps@123` | Driver compliance, license checks, suspensions |
| **Financial Analyst** | `finance@example.com` | `TransitOps@123` | Cost ledgers, fuel consumption, ROI analytics |
| **Driver** | `driver@example.com` | `TransitOps@123` | Assigned trip view and trip completion |

---

## 📡 REST API Endpoints Reference

All API routes are prefixed with `/api/`. Requests requiring authentication require the standard header:  
`Authorization: Bearer <access_token>`

### 1. Authentication & Profile
| Method | Endpoint | Description | Permissions |
|---|---|---|---|
| `POST` | `/auth/token/` | Obtain JWT access and refresh token pair | Public |
| `POST` | `/auth/token/refresh/` | Refresh expired access token | Public |
| `GET` | `/auth/me/` | Retrieve current authenticated user profile | Authenticated |
| `PATCH` | `/auth/me/` | Update profile (First Name, Last Name, Phone) | Authenticated |

### 2. Dashboard & Reporting
| Method | Endpoint | Description | Permissions |
|---|---|---|---|
| `GET` | `/dashboard/` | Real-time operational KPIs & license alerts | Authenticated |
| `GET` | `/reports/vehicles/` | Aggregated per-vehicle costs & fuel efficiency | Manager / Analyst |

### 3. Fleet Management
| Method | Endpoint | Description | Permissions |
|---|---|---|---|
| `GET` | `/vehicles/` | List all vehicles (supports `?status=`, `?region=`) | Authenticated |
| `POST` | `/vehicles/` | Register a new vehicle | Fleet Manager |
| `GET` | `/vehicles/{id}/` | Retrieve vehicle detail | Authenticated |
| `PUT/PATCH`| `/vehicles/{id}/` | Update vehicle attributes | Fleet Manager |
| `POST` | `/vehicles/{id}/retire/`| Soft-retire vehicle from operations | Fleet Manager |

### 4. Driver Management
| Method | Endpoint | Description | Permissions |
|---|---|---|---|
| `GET` | `/drivers/` | List drivers (supports `?status=`, `?license_category=`) | Authenticated |
| `POST` | `/drivers/` | Register new driver profile | Safety Officer |
| `GET` | `/drivers/{id}/` | Retrieve driver profile detail | Authenticated |
| `POST` | `/drivers/{id}/suspend/` | Suspend driver from eligibility | Safety Officer |
| `POST` | `/drivers/{id}/reinstate/`| Restore suspended driver to Available | Safety Officer |

### 5. Trip Dispatch & Execution
| Method | Endpoint | Description | Permissions |
|---|---|---|---|
| `GET` | `/trips/` | List trips (auto-filtered for Drivers) | Authenticated |
| `POST` | `/trips/` | Create a new Draft trip | Fleet Manager |
| `POST` | `/trips/{id}/dispatch/` | Validate rules and dispatch trip | Fleet Manager |
| `POST` | `/trips/{id}/complete/` | Complete trip, update odometer, record fuel | Fleet Mgr / Driver |
| `POST` | `/trips/{id}/cancel/` | Cancel dispatched trip and release assets | Fleet Manager |

### 6. Maintenance Logs
| Method | Endpoint | Description | Permissions |
|---|---|---|---|
| `GET` | `/maintenance/` | List maintenance sessions | Authenticated |
| `POST` | `/maintenance/` | Open maintenance log (sets vehicle to In Shop)| Fleet Manager |
| `POST` | `/maintenance/{id}/close/` | Close maintenance (returns vehicle to Available)| Fleet Manager |

### 7. Finance & Expenses
| Method | Endpoint | Description | Permissions |
|---|---|---|---|
| `GET` | `/fuel-logs/` | List fuel log entries | Manager / Analyst |
| `POST` | `/fuel-logs/` | Manually log fuel expense | Manager / Analyst |
| `GET` | `/expense-logs/` | List incidental expense logs | Manager / Analyst |
| `POST` | `/expense-logs/` | Log incidental expense (toll, fine, parking) | Manager / Analyst |

### 8. Local AI Assistant (Ollama)
| Method | Endpoint | Description | Permissions |
|---|---|---|---|
| `GET` | `/ai/status/` | Check local Ollama server & model status | Admin / Fleet Manager |
| `POST` | `/ai/chat/` | Query live TransitOps data with links & dashboard visuals | Admin / Fleet Manager |

> **Recommended Local Ollama Model:** `qwen2.5:3b` (`ollama pull qwen2.5:3b`) — fast, free, low-RAM (~1.9 GB), and reliable for structured operational queries. Configured in `.env` via `OLLAMA_BASE_URL` and `OLLAMA_MODEL`.

---

## 🏆 Coding Standards & Architectural Highlights

* **Atomic Transactions:** Critical multi-object status updates (e.g., dispatching trips, completing trips with odometer sync and fuel entry generation) execute inside `transaction.atomic()` blocks to guarantee database integrity.
* **Separation of Concerns:** Business logic resides inside domain models and serializers, ensuring that rule validations cannot be bypassed by external API callers.
* **Stateless Token Management:** The frontend securely handles JWT storage in `localStorage` and automatically sends `Bearer` tokens with reactive re-auth redirect hooks on expiration.
* **Pure CSS Design System:** Engineered with zero bloated utility CSS frameworks. Built entirely with modern CSS custom properties, glassmorphism backdrop filters, CSS Grid, and Flexbox for featherweight loading performance.
* **Mobile-Responsive Ergonomics:** Touch targets strictly maintain 44px+ minimum heights, action menus adapt from horizontal tables to full-width mobile action strips, and modals intelligently slide up from viewport bottoms on smaller handheld screens.

---

## 📄 License & Attribution

TransitOps is developed as a proprietary Smart Transport Operations Platform. Designed and engineered for high-reliability commercial fleet operations.

