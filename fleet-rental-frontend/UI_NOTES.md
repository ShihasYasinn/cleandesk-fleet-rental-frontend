# FleetOps UI Notes

## Architecture & Connected API Layer
- `src/services/api.js`: Axios client configured against `VITE_API_BASE_URL || "http://127.0.0.1:8000"`. Attaches `Authorization: Bearer <access_token>`, normalizes Django REST error envelopes (`{ status: false, message, error_code, errors }`) into `ApiError`, and clears auth state on `401 AUTHENTICATION_FAILED`.
- `src/services/userService.js`: Superadmin User Management CRUD (`GET /users/`, `GET /users/{id}/`, `POST /users/`, `PATCH /users/{id}/`, `PUT /users/{id}/`, `DELETE /users/{id}/`).
- `src/services/analyticsService.js`: Superadmin, Manager & Coordinator Analytics (`GET /analytics/superadmin-dashboard/`, `GET /analytics/branch-summary/`, `GET /analytics/manager-dashboard/`, `GET /analytics/coordinator-dashboard/`).
- `src/features/auth/authService.js`: `POST /auth/login/`, `POST /auth/logout/`, `POST /auth/register/`.
- `src/features/fleet/fleetService.js`: `GET /vehicles/`, `GET /vehicles/branch/{branch_name}/`, `GET /vehicles/{id}/`, `POST /vehicles/`, `PATCH /vehicles/{id}/`, `PUT /vehicles/{id}/`, `DELETE /vehicles/{id}/`.
- `src/features/bookings/bookingsService.js`: `GET /bookings/`, `GET /bookings/my-bookings/` (Coordinator own bookings), `GET /bookings/{id}/`, `POST /bookings/` (Coordinator only), `POST /bookings/{id}/pay/` (Simulated Razorpay checkout & auto-confirm), `PATCH /bookings/{id}/status/`.
- `src/store/WebSocketProvider.jsx` & `src/hooks/useAvailabilitySocket.js`: Single authenticated WebSocket client connected to `${VITE_WS_BASE_URL || "ws://localhost:8000"}/ws/availability/`, with StrictMode-safe mount guard, exponential backoff (`1s → 2s → 5s → 10s → 15s`), event deduplication (`2s` window), branch-manager filtering, and `Live Sync` / `Reconnecting...` / `Offline` status in `Topbar`.

## RBAC & Superadmin Sidebar Alignment
- **Superadmin (`is_superuser === true`)**: Redirected on login to `/superadmin` (`?tab=overview`). Sidebar maps exclusively to Superadmin capabilities:
  - `Overview` → `/superadmin?tab=overview` (`GET /analytics/superadmin-dashboard/`)
  - `Branch Summary` → `/superadmin?tab=branch-summary` (`GET /analytics/branch-summary/`)
  - `Users` → `/superadmin?tab=users` (`GET/POST/PATCH/DELETE /users/`)
  - `Fleet` → `/superadmin?tab=fleet` (`GET /vehicles/`, `GET /vehicles/branch/{branch_name}/`, `GET/POST/PATCH/DELETE /vehicles/{id}/`)
  - `Bookings` → `/superadmin?tab=bookings` (`GET /bookings/`, `GET /bookings/{id}/`, `PATCH /bookings/{id}/status/`)
  - `Django Admin` → `${VITE_API_BASE_URL}/admin/` (`GET /admin/`)
- **Branch Manager (`role === "MANAGER"`)**: Redirected on login to `/manager`. Sidebar maps exclusively to own-branch Manager APIs:
  - `Dashboard` → `/manager` (`GET /analytics/branch-summary/`)
  - `Fleet` → `/manager/fleet` (`GET /vehicles/`, `GET/POST/PATCH/DELETE /vehicles/{id}/`, branch locked)
  - `Bookings` → `/manager/bookings` (`GET /bookings/`, `GET /bookings/{id}/`, `PATCH /bookings/{id}/status/`)
- **Booking Coordinator (`role === "COORDINATOR"`)**: Redirected on login to `/coordinator`. Sidebar maps exclusively to Coordinator APIs:
  - `Dashboard` → `/coordinator` (`GET /analytics/coordinator-dashboard/`)
  - `Fleet Explorer` → `/coordinator/fleet` (`GET /vehicles/`, `GET /vehicles/branch/{branch_name}/`, `GET /vehicles/{id}/`, `POST /bookings/`)
  - `My Bookings` → `/coordinator/bookings` (`GET /bookings/my-bookings/`, `GET /bookings/{id}/`)
