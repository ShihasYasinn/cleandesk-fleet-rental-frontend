import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/errors';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import NotFoundPage from './NotFoundPage';
import AccessDeniedPage from './AccessDeniedPage';

const FleetPage = lazy(() => import('../features/fleet/pages/FleetPage'));
const BookingsPage = lazy(() => import('../features/bookings/pages/BookingsPage'));
const CoordinatorDashboardPage = lazy(() =>
  import('../features/bookings/pages/CoordinatorDashboardPage')
);
const DashboardPage = lazy(() => import('../features/dashboard/pages/DashboardPage'));
const ManagerBookingsPage = lazy(() =>
  import('../features/dashboard/pages/ManagerBookingsPage')
);
const ManagerFleetPage = lazy(() =>
  import('../features/dashboard/pages/ManagerFleetPage')
);
const SuperadminPage = lazy(() =>
  import('../features/superadmin/pages/SuperadminPage')
);

function RootRedirect() {
  const { isAuthenticated, homeRoute } = useAuth();
  return <Navigate to={isAuthenticated ? homeRoute : '/login'} replace />;
}

function PublicOnly({ children }) {
  const { isAuthenticated, homeRoute } = useAuth();
  if (isAuthenticated) {
    return <Navigate to={homeRoute} replace />;
  }
  return children;
}

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

function RequireSuperadmin({ children }) {
  const { isAuthenticated, isSuperuser, homeRoute } = useAuth();
  const { showToast } = useToast();
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated && !isSuperuser && !notifiedRef.current) {
      notifiedRef.current = true;
      showToast({
        type: 'error',
        title: 'Access restricted',
        message: getErrorMessage('UNAUTHORIZED_ROLE'),
      });
    }
    if (isSuperuser) {
      notifiedRef.current = false;
    }
  }, [isAuthenticated, isSuperuser, showToast]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!isSuperuser) {
    return <Navigate to={homeRoute} replace />;
  }
  return children;
}

function RequireManager({ children }) {
  const { isAuthenticated, isSuperuser, isManager, homeRoute } = useAuth();
  const { showToast } = useToast();
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated && !isManager && !notifiedRef.current) {
      notifiedRef.current = true;
      showToast({
        type: 'error',
        title: 'Access restricted',
        message: getErrorMessage('UNAUTHORIZED_ROLE'),
      });
    }
    if (isManager) {
      notifiedRef.current = false;
    }
  }, [isAuthenticated, isManager, showToast]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (isSuperuser) {
    return <Navigate to="/superadmin?tab=branch-summary" replace />;
  }
  if (!isManager) {
    return <Navigate to={homeRoute} replace />;
  }
  return children;
}

function RequireCoordinator({ children }) {
  const { isAuthenticated, isSuperuser, isManager, isCoordinator, homeRoute } = useAuth();
  const { showToast } = useToast();
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated && !isCoordinator && !notifiedRef.current) {
      notifiedRef.current = true;
      showToast({
        type: 'error',
        title: 'Access restricted',
        message: getErrorMessage('UNAUTHORIZED_ROLE'),
      });
    }
    if (isCoordinator) {
      notifiedRef.current = false;
    }
  }, [isAuthenticated, isCoordinator, showToast]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (isSuperuser) {
    return <Navigate to="/superadmin" replace />;
  }
  if (isManager) {
    return <Navigate to="/manager" replace />;
  }
  if (!isCoordinator) {
    return <Navigate to={homeRoute} replace />;
  }
  return children;
}

function RoleScopedFleet() {
  const { isAuthenticated, isSuperuser, isManager } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (isSuperuser) return <Navigate to="/superadmin?tab=fleet" replace />;
  if (isManager) return <Navigate to="/manager/fleet" replace />;
  return <Navigate to="/coordinator/fleet" replace />;
}

function RoleScopedBookings() {
  const { isAuthenticated, isSuperuser, isManager } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (isSuperuser) return <Navigate to="/superadmin?tab=bookings" replace />;
  if (isManager) return <Navigate to="/manager/bookings" replace />;
  return <Navigate to="/coordinator/bookings" replace />;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route
          path="/login"
          element={
            <PublicOnly>
              <LoginPage />
            </PublicOnly>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnly>
              <RegisterPage />
            </PublicOnly>
          }
        />

        <Route
          path="/superadmin"
          element={
            <RequireSuperadmin>
              <SuperadminPage />
            </RequireSuperadmin>
          }
        />

        <Route
          path="/manager"
          element={
            <RequireManager>
              <DashboardPage />
            </RequireManager>
          }
        />
        <Route
          path="/manager/fleet"
          element={
            <RequireManager>
              <ManagerFleetPage />
            </RequireManager>
          }
        />
        <Route
          path="/manager/bookings"
          element={
            <RequireManager>
              <ManagerBookingsPage />
            </RequireManager>
          }
        />
        <Route path="/dashboard" element={<Navigate to="/manager" replace />} />

        <Route
          path="/coordinator"
          element={
            <RequireCoordinator>
              <CoordinatorDashboardPage />
            </RequireCoordinator>
          }
        />
        <Route
          path="/coordinator/fleet"
          element={
            <RequireCoordinator>
              <FleetPage />
            </RequireCoordinator>
          }
        />
        <Route
          path="/coordinator/bookings"
          element={
            <RequireCoordinator>
              <BookingsPage />
            </RequireCoordinator>
          }
        />

        <Route path="/fleet" element={<RoleScopedFleet />} />
        <Route path="/bookings" element={<RoleScopedBookings />} />

        <Route
          path="/access-denied"
          element={
            <RequireAuth>
              <AccessDeniedPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
