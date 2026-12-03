import { useCallback, useEffect, useMemo, useState } from 'react';
import { logoutUser } from '../features/auth/authService';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  USER_STORAGE_KEY,
  setUnauthorizedHandler,
} from '../services/api';
import { AuthContext } from './authContext';

function readStoredAuth() {
  try {
    const access = localStorage.getItem(ACCESS_TOKEN_KEY);
    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    if (access && rawUser) {
      const user = JSON.parse(rawUser);
      if (user && user.id && user.email) {
        return { access, refresh, user };
      }
    }
  } catch {
    // Ignore corrupt localStorage entries
  }
  return { access: null, refresh: null, user: null };
}

function getHomeRouteForUser(user) {
  if (!user) return '/login';
  if (user.is_superuser === true) return '/superadmin';
  if (user.role === 'MANAGER') return '/manager';
  return '/coordinator';
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  const clearAuth = useCallback(() => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setAuth({ access: null, refresh: null, user: null });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuth();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearAuth]);

  const loginSession = useCallback(({ access, refresh, user }) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, access);
    if (refresh) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
    }
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    setAuth({ access, refresh: refresh || null, user });
  }, []);

  const logout = useCallback(async () => {
    const refreshToken =
      auth.refresh || localStorage.getItem(REFRESH_TOKEN_KEY);
    try {
      await logoutUser(refreshToken);
    } catch {
      // Always clear local auth tokens & state even if token is already expired
    } finally {
      clearAuth();
    }
  }, [auth.refresh, clearAuth]);

  const value = useMemo(() => {
    const user = auth.user;
    const isSuperuser = Boolean(user?.is_superuser === true);
    const role = user?.role || null;
    const isManager = Boolean(isSuperuser || role === 'MANAGER');
    const isCoordinator = Boolean(!isSuperuser && role === 'COORDINATOR');

    return {
      user,
      accessToken: auth.access,
      refreshToken: auth.refresh,
      role,
      isSuperuser,
      isManager,
      isCoordinator,
      isAuthenticated: Boolean(auth.access && user),
      homeRoute: getHomeRouteForUser(user),
      loginSession,
      logout,
      clearAuth,
    };
  }, [auth, loginSession, logout, clearAuth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
