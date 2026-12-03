# FleetOps — Multi-Branch B2B Fleet & Rental Operations Portal (Frontend)

Frontend web application for the Multi-Branch B2B Fleet and Rental Operations Portal, built with React, Vite, plain CSS design tokens, and CSS Modules. Connects to the Django REST Framework API and Django Channels WebSocket backend.

---

## Prerequisites

- **Node.js:** v20.x or higher (LTS recommended)
- **npm:** v10.x or higher
- **Backend Service:** Running Django REST Framework + Django Channels ASGI server (`daphne` or `uvicorn`) at `http://localhost:8000` (with WebSocket endpoint `/ws/availability/`).

---

## Project Setup (Local Development)

1. **Clone the repository and enter the frontend directory:**

```bash
git clone <your-repo-url>
cd cleandesk-fleet-rental-frontend/fleet-rental-frontend
```

2. **Create the environment file:**

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Verify `.env` values:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_BASE_URL=ws://localhost:8000
```

- `VITE_API_BASE_URL`: Base URL of the Django backend without a trailing `/api` suffix.
- `VITE_WS_BASE_URL`: Base WebSocket URL of the Django Channels ASGI server.

3. **Install dependencies:**

```bash
npm install
```

4. **Start the development server:**

```bash
npm run dev
```

The app starts at `http://localhost:5173` (or the next available port printed by Vite).

5. **Available npm scripts:**

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run lint` | Run ESLint across all `.js` and `.jsx` files |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Docker Setup

From `fleet-rental-frontend/`:

1. **Build the image** (pass API/WS URLs at build time since Vite bakes `VITE_*` variables into static assets):

```bash
docker build \
  --build-arg VITE_API_BASE_URL=http://localhost:8000 \
  --build-arg VITE_WS_BASE_URL=ws://localhost:8000 \
  -t fleetops-frontend .
```

2. **Run the container:**

```bash
docker run -p 3000:80 fleetops-frontend
```

The production Nginx server exposes the app on `http://localhost:3000` with SPA fallback routing configured in `nginx.conf`.

---

## Project Structure

```text
fleet-rental-frontend/
├── public/
├── src/
│   ├── components/         # Shared UI primitives (AppShell, Sidebar, Topbar, Button, Input, Select,
│   │                       # FormField, Modal, ConfirmDialog, Drawer, ToastProvider, FilterBar,
│   │                       # Pagination, KpiCard, StatusBadge, PaymentBadge, Skeleton, EmptyState)
│   ├── features/
│   │   ├── auth/           # LoginPage, RegisterPage, authService.js
│   │   ├── bookings/       # CoordinatorDashboardPage, BookingsPage, BookingDrawer, IncentiveTable,
│   │   │                   # PayBookingDialog, bookingsService.js
│   │   ├── dashboard/      # Manager DashboardPage, ManagerFleetPage, ManagerBookingsPage,
│   │   │                   # CoordinatorLeaderboard, dashboardService.js
│   │   ├── fleet/          # FleetPage, VehicleCard, VehicleTable, AvailabilityCalendar,
│   │   │                   # VehicleFormDrawer, fleetService.js
│   │   └── superadmin/     # SuperadminPage, SuperadminOverviewTab, BranchSummaryTab, UsersTab,
│   │                       # FleetOversightTab, BookingsOversightTab, detail modals
│   ├── hooks/              # useAuth.js, useAvailabilitySocket.js, useHighlightIds.js, useToast.js
│   ├── routes/             # AppRoutes.jsx (lazy-loaded RBAC routes), NotFoundPage, AccessDeniedPage
│   ├── services/           # api.js (Axios + interceptors), userService.js, analyticsService.js
│   ├── store/              # authStore.jsx, WebSocketProvider.jsx, context definitions
│   ├── styles/             # tokens.css (design tokens), base.css (reset & accessibility rules)
│   └── utils/              # pricing.js, availability.js, format.js, validators.js, errors.js, focusTrap.js
├── .env.example
├── Dockerfile
├── nginx.conf
└── package.json
```

---

## Roles & RBAC Routing

Routes and sidebar navigation are guarded by `is_superuser` and `role` from the authenticated user object:

### Public Routes
- `/login` (`POST /auth/login/`): Email + password sign-in; redirects based on role.
- `/register` (`POST /auth/register/`): Registers `BOOKING COORDINATOR` or `BRANCH MANAGER`, stores JWT tokens, and redirects to the role workspace.

### Superadmin (`is_superuser === true`)
- `/superadmin?tab=overview`: Organization-wide and branch-filtered analytics (`GET /analytics/superadmin-dashboard/`).
- `/superadmin?tab=branch-summary`: Branch KPIs, pending approvals, and leaderboard (`GET /analytics/branch-summary/`).
- `/superadmin?tab=users`: User management CRUD (`GET/POST/PATCH/PUT/DELETE /users/`).
- `/superadmin?tab=fleet`: Cross-branch vehicle CRUD and availability calendar (`GET /vehicles/`, `GET /vehicles/branch/<branch_name>/`, `GET/POST/PATCH/PUT/DELETE /vehicles/<id>/`).
- `/superadmin?tab=bookings`: Cross-branch bookings oversight, status transitions, and payment capture (`GET /bookings/`, `GET /bookings/<id>/`, `PATCH /bookings/<id>/status/`, `POST /bookings/<id>/pay/`).
- External link to Django Admin (`/admin/`).

### Branch Manager (`role === "MANAGER"`)
- `/manager`: Branch-scoped dashboard (`GET /analytics/branch-summary/`), KPI strip, `IncentiveTable` for pending approvals and recent bookings, and branch coordinator leaderboard.
- `/manager/fleet`: Own-branch vehicle management (`GET /vehicles/`, `GET/POST/PATCH/DELETE /vehicles/<id>/`) with Grid, Table, and Calendar views.
- `/manager/bookings`: Own-branch bookings list (`GET /bookings/`, `PATCH /bookings/<id>/status/`, `POST /bookings/<id>/pay/`).

### Booking Coordinator (`role === "COORDINATOR"`)
- `/coordinator`: Coordinator dashboard (`GET /analytics/coordinator-dashboard/`), earned and pending incentives, recent bookings, and cross-branch fleet availability.
- `/coordinator/fleet`: Cross-branch Fleet Explorer (`GET /vehicles/`, `GET /vehicles/branch/<branch_name>/`, `GET /vehicles/<id>/`) with Grid, Table, and 7-day interactive `AvailabilityCalendar`, plus 2-step `BookingDrawer` (`POST /bookings/` followed by simulated Razorpay `POST /bookings/<id>/pay/`).
- `/coordinator/bookings`: Coordinator's own bookings (`GET /bookings/my-bookings/`) with `PaymentBadge` and `Pay & Confirm`.

---

## Architecture Notes

### API Client & Error Handling (`src/services/api.js`, `src/utils/errors.js`)
- Attaches `Authorization: Bearer <access_token>` to all protected endpoints (skipped on `/auth/login/` and `/auth/register/`).
- Normalizes Django REST JSON error responses (`{ status: false, message, error_code, errors }`) into `ApiError`.
- Maps field-level validation errors inline via `extractFieldErrors` and displays toast alerts for API errors (`VEHICLE_UNAVAILABLE_FOR_DATES`, `INVALID_DATE_RANGE`, `DUPLICATE_REGISTRATION`, `UNAUTHORIZED_ROLE`, `INVALID_STATUS_TRANSITION`, `DATA_CONFLICT`).
- On `401 AUTHENTICATION_FAILED`, clears stored auth state and redirects to `/login`.

### Real-Time WebSocket Sync (`src/store/WebSocketProvider.jsx`, `src/hooks/useAvailabilitySocket.js`)
- Mounted once at the application root inside `App.jsx`; connects to `${VITE_WS_BASE_URL}/ws/availability/` only when authenticated and closes cleanly on logout.
- Uses a 40ms mount guard to prevent duplicate connections under React `StrictMode` and reconnects with bounded backoff (`1s`, `2s`, `5s`, `10s`, `15s`).
- Deduplicates events by `(event_type, booking_id, booking_status)` within a 2-second window.
- Filters events by `branch_name` for Branch Managers so only matching branch updates trigger alerts and refreshes.
- Displays `Live Sync`, `Reconnecting...`, or `Offline` in `Topbar` and triggers a 2-second visual highlight on updated vehicle cards and booking rows.

### Availability & Incentive Calculation (`src/utils/availability.js`, `src/utils/pricing.js`)
- Paired date-range queries (`available_from` & `available_to` for vehicles; `start_date` & `end_date` for bookings) are sent in `YYYY-MM-DD` format only when both dates are selected.
- Vehicle status badges (`Available`, `Booked`, `Maintenance`, `Inactive`) and the 7-day `AvailabilityCalendar` evaluate inclusive date overlap (`startA <= endB && endA >= startB`) against active `PENDING` and `CONFIRMED` bookings.
- Rental quote and incentive preview compute inclusive rental days (`end - start + 1`), `total_amount = days * daily_rate`, and tiered coordinator incentives (`5%` under ₹10,000; `8%` for ₹10,000 or more).
