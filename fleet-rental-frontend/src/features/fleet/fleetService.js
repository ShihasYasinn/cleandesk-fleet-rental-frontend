import api from '../../services/api';

function cleanParams(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([key, val]) => {
    if (
      val !== undefined &&
      val !== null &&
      val !== '' &&
      val !== 'ALL' &&
      val !== 'All'
    ) {
      cleaned[key] = val;
    }
  });
  return cleaned;
}

function buildVehicleQuery(filters = {}, includeBranch = true) {
  const from = filters.available_from || filters.start_date;
  const to = filters.available_to || filters.end_date;
  const hasPairedDates = Boolean(from && to);

  return cleanParams({
    branch_name: includeBranch ? filters.branch_name : undefined,
    category: filters.category ? String(filters.category).toUpperCase() : undefined,
    status: filters.status ? String(filters.status).toUpperCase() : undefined,
    search: filters.search?.trim(),
    available_from: hasPairedDates ? from : undefined,
    available_to: hasPairedDates ? to : undefined,
    page: filters.page || 1,
    page_size: filters.page_size || 20,
  });
}

function unwrapPaginatedVehicles(body, query) {
  const items = Array.isArray(body.data) ? body.data : [];
  return {
    items,
    pagination: body.pagination || {
      total_items: items.length,
      total_pages: 1,
      current_page: query.page || 1,
      page_size: query.page_size || 20,
      has_next: false,
      has_previous: false,
      next: null,
      previous: null,
    },
  };
}

/**
 * Fetches paginated vehicles from GET /vehicles/.
 * @param {object} filters
 * @returns {Promise<{ items: object[], pagination: object }>}
 */
export async function getVehicles(filters = {}) {
  const query = buildVehicleQuery(filters, true);
  const response = await api.get('/vehicles/', { params: query });
  return unwrapPaginatedVehicles(response.data, query);
}

/**
 * Fetches paginated vehicles for a specific branch via GET /vehicles/branch/{branch_name}/.
 * @param {string} branchName
 * @param {object} filters
 * @returns {Promise<{ items: object[], pagination: object }>}
 */
export async function getVehiclesByBranch(branchName, filters = {}) {
  const query = buildVehicleQuery(filters, false);
  const encodedBranch = encodeURIComponent(branchName.trim());
  const response = await api.get(`/vehicles/branch/${encodedBranch}/`, {
    params: query,
  });
  return unwrapPaginatedVehicles(response.data, query);
}

/**
 * Retrieves single vehicle detail: GET /vehicles/{id}/
 * @param {number|string} id
 * @returns {Promise<object>}
 */
export async function getVehicleById(id) {
  const response = await api.get(`/vehicles/${id}/`);
  return response.data.data;
}

function buildVehicleBody(payload) {
  const rateNum = Number(payload.daily_rate);
  return {
    branch_name: payload.branch_name.trim(),
    registration_number: String(payload.registration_number || '')
      .trim()
      .toUpperCase(),
    model_name: payload.model_name.trim(),
    category: String(payload.category || '').toUpperCase(),
    daily_rate: Number.isFinite(rateNum)
      ? rateNum.toFixed(2)
      : String(payload.daily_rate),
    status: String(payload.status || 'AVAILABLE').toUpperCase(),
  };
}

/**
 * Creates a fleet vehicle: POST /vehicles/
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function createVehicle(payload) {
  const response = await api.post('/vehicles/', buildVehicleBody(payload));
  return response.data.data;
}

/**
 * Partially updates a fleet vehicle: PATCH /vehicles/{id}/
 * @param {number|string} id
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function updateVehicle(id, payload) {
  const response = await api.patch(`/vehicles/${id}/`, buildVehicleBody(payload));
  return response.data.data;
}

/**
 * Full updates a fleet vehicle: PUT /vehicles/{id}/
 * @param {number|string} id
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function replaceVehicle(id, payload) {
  const response = await api.put(`/vehicles/${id}/`, buildVehicleBody(payload));
  return response.data.data;
}

/**
 * Deletes a fleet vehicle: DELETE /vehicles/{id}/
 * @param {number|string} id
 * @returns {Promise<void>}
 */
export async function deleteVehicle(id) {
  await api.delete(`/vehicles/${id}/`);
}
