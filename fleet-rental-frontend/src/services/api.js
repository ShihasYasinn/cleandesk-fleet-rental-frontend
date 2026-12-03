import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export const WS_BASE_URL =
  import.meta.env.VITE_WS_BASE_URL || 'ws://127.0.0.1:8000';

export const ACCESS_TOKEN_KEY = 'access_token';
export const REFRESH_TOKEN_KEY = 'refresh_token';
export const USER_STORAGE_KEY = 'fleetops_user';

let onUnauthorizedCallback = null;

/**
 * Registers a callback invoked on 401 AUTHENTICATION_FAILED responses.
 * @param {() => void} handler
 */
export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

/**
 * Normalized API error matching Django REST's structured JSON error envelope.
 */
export class ApiError extends Error {
  constructor({
    message = 'Request failed. Please try again.',
    errorCode = 'UNKNOWN_ERROR',
    errors = null,
    httpStatus = 0,
  }) {
    super(message);
    this.name = 'ApiError';
    this.error_code = errorCode;
    this.code = errorCode;
    this.errors = errors;
    this.httpStatus = httpStatus;
  }
}

/**
 * Converts a DRF `errors` map ({ field: ["msg"] | "msg" }) into flat strings.
 * @param {unknown} err
 * @returns {Record<string, string>}
 */
export function extractFieldErrors(err) {
  const raw = err?.errors;
  if (!raw || typeof raw !== 'object') return {};

  const mapped = {};
  Object.entries(raw).forEach(([field, val]) => {
    if (Array.isArray(val) && val.length > 0) {
      mapped[field] = String(val[0]);
    } else if (typeof val === 'string' && val.trim()) {
      mapped[field] = val;
    } else if (val && typeof val === 'object') {
      const nested = Object.values(val).flat()[0];
      if (nested) mapped[field] = String(nested);
    }
  });
  return mapped;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const url = String(config.url || '');
  const isPublicAuth =
    url.includes('/auth/login/') || url.includes('/auth/register/');
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token && !isPublicAuth) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const payload = response.data;
    if (payload && typeof payload === 'object' && payload.status === false) {
      throw new ApiError({
        message: payload.message || 'Request failed.',
        errorCode: payload.error_code || 'VALIDATION_ERROR',
        errors: payload.errors || null,
        httpStatus: response.status,
      });
    }
    return response;
  },
  (error) => {
    const status = error.response?.status || 0;
    const payload = error.response?.data;
    const requestUrl = String(error.config?.url || '');

    const errorCode =
      payload?.error_code ||
      (status === 401
        ? 'AUTHENTICATION_FAILED'
        : status === 403
          ? 'UNAUTHORIZED_ROLE'
          : status === 404
            ? 'NOT_FOUND'
            : status === 409
              ? 'DATA_CONFLICT'
              : 'NETWORK_ERROR');

    const message =
      payload?.message ||
      (status === 0
        ? 'Unable to reach the server. Check that the backend is running.'
        : error.message || 'Request failed. Please try again.');

    const isLoginRequest = requestUrl.includes('/auth/login/');
    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      onUnauthorizedCallback?.();
    }

    return Promise.reject(
      new ApiError({
        message,
        errorCode,
        errors: payload?.errors || null,
        httpStatus: status,
      })
    );
  }
);

export default api;
