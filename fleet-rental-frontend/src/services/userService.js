import api from './api';

function cleanParams(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'ALL') {
      cleaned[key] = val;
    }
  });
  return cleaned;
}

/**
 * Lists users (Superadmin only): GET /users/
 * @param {{ page?: number, page_size?: number, role?: string, branch_name?: string, search?: string }} params
 * @returns {Promise<{ items: object[], pagination: object }>}
 */
export async function getUsers(params = {}) {
  const response = await api.get('/users/', {
    params: cleanParams(params),
  });
  const body = response.data;
  return {
    items: Array.isArray(body.data) ? body.data : [],
    pagination: body.pagination || {
      total_items: Array.isArray(body.data) ? body.data.length : 0,
      total_pages: 1,
      current_page: params.page || 1,
      page_size: params.page_size || 10,
      has_next: false,
      has_previous: false,
      next: null,
      previous: null,
    },
  };
}

/**
 * Retrieves single user detail: GET /users/{id}/
 * @param {number|string} id
 * @returns {Promise<object>}
 */
export async function getUserById(id) {
  const response = await api.get(`/users/${id}/`);
  return response.data.data;
}

/**
 * Creates a user (Superadmin only): POST /users/
 * @param {{ name: string, email: string, role: string, branch_name: string, password: string }} payload
 * @returns {Promise<object>}
 */
export async function createUser(payload) {
  const response = await api.post('/users/', {
    name: payload.name.trim(),
    email: payload.email.trim(),
    role: payload.role,
    branch_name: payload.branch_name.trim(),
    password: payload.password,
  });
  return response.data.data;
}

/**
 * Edits a user (Superadmin only): PATCH /users/{id}/
 * Omits password unless explicitly provided.
 * @param {number|string} id
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function updateUser(id, payload) {
  const body = {
    name: payload.name.trim(),
    email: payload.email.trim(),
    role: payload.role,
    branch_name: payload.branch_name.trim(),
    is_active: Boolean(payload.is_active),
  };
  if (payload.password && payload.password.length > 0) {
    body.password = payload.password;
  }
  const response = await api.patch(`/users/${id}/`, body);
  return response.data.data;
}

/**
 * Full updates a user (Superadmin only): PUT /users/{id}/
 * @param {number|string} id
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function replaceUser(id, payload) {
  const body = {
    name: payload.name.trim(),
    email: payload.email.trim(),
    role: payload.role,
    branch_name: payload.branch_name.trim(),
    is_active: Boolean(payload.is_active),
  };
  if (payload.password && payload.password.length > 0) {
    body.password = payload.password;
  }
  const response = await api.put(`/users/${id}/`, body);
  return response.data.data;
}

/**
 * Deletes a user (Superadmin only): DELETE /users/{id}/
 * @param {number|string} id
 * @returns {Promise<void>}
 */
export async function deleteUser(id) {
  await api.delete(`/users/${id}/`);
}
