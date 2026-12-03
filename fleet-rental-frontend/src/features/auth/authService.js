import api from '../../services/api';

/**
 * Authenticates a user against POST /auth/login/.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ access: string, refresh: string, user: object }>}
 */
export async function loginUser({ email, password }) {
  const response = await api.post('/auth/login/', {
    email: email.trim(),
    password,
  });
  return response.data.data;
}

/**
 * Logs out a user against POST /auth/logout/.
 * @param {string|null} refresh
 * @returns {Promise<void>}
 */
export async function logoutUser(refresh) {
  if (!refresh) return;
  await api.post('/auth/logout/', { refresh });
}

/**
 * Registers a user if public registration endpoint is enabled.
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function registerUser(payload) {
  const response = await api.post('/auth/register/', payload);
  return response.data.data;
}
