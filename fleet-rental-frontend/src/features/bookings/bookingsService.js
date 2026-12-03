import api from '../../services/api';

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
 * Normalizes a booking record from the backend (nested `vehicle` object)
 * so table and drawer components can read both nested and flat fields seamlessly.
 */
export function normalizeBooking(b) {
  if (!b) return b;
  return {
    ...b,
    vehicle_id: b.vehicle_id || b.vehicle?.id,
    registration_number: b.registration_number || b.vehicle?.registration_number || '—',
    model_name: b.model_name || b.vehicle?.model_name || '—',
    branch_name: b.branch_name || b.vehicle?.branch_name || '—',
  };
}

/**
 * Fetches paginated bookings: GET /bookings/
 * @param {object} filters
 * @returns {Promise<{ items: object[], pagination: object }>}
 */
export async function getBookings(filters = {}) {
  const hasPairedDates = Boolean(filters.start_date && filters.end_date);
  const query = cleanParams({
    status: filters.status,
    branch_name: filters.branch_name,
    vehicle_id: filters.vehicle_id,
    start_date: hasPairedDates ? filters.start_date : undefined,
    end_date: hasPairedDates ? filters.end_date : undefined,
    page: filters.page || 1,
    page_size: filters.page_size || 20,
  });

  const response = await api.get('/bookings/', { params: query });
  const body = response.data;
  const items = Array.isArray(body.data) ? body.data.map(normalizeBooking) : [];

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
 * Fetches paginated bookings belonging to the logged-in Booking Coordinator:
 * GET /bookings/my-bookings/
 * @param {object} filters
 * @returns {Promise<{ items: object[], pagination: object }>}
 */
export async function getMyBookings(filters = {}) {
  const hasPairedDates = Boolean(filters.start_date && filters.end_date);
  const query = cleanParams({
    status: filters.status,
    branch_name: filters.branch_name,
    vehicle_id: filters.vehicle_id,
    start_date: hasPairedDates ? filters.start_date : undefined,
    end_date: hasPairedDates ? filters.end_date : undefined,
    page: filters.page || 1,
    page_size: filters.page_size || 10,
  });

  const response = await api.get('/bookings/my-bookings/', { params: query });
  const body = response.data;
  const items = Array.isArray(body.data) ? body.data.map(normalizeBooking) : [];

  return {
    items,
    pagination: body.pagination || {
      total_items: items.length,
      total_pages: 1,
      current_page: query.page || 1,
      page_size: query.page_size || 10,
      has_next: false,
      has_previous: false,
      next: null,
      previous: null,
    },
  };
}

/**
 * Fetches a single booking detail: GET /bookings/{id}/
 * @param {number|string} id
 * @returns {Promise<object>}
 */
export async function getBookingById(id) {
  const response = await api.get(`/bookings/${id}/`);
  return normalizeBooking(response.data.data);
}

/**
 * Creates a booking (COORDINATOR accounts only): POST /bookings/
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function createBooking(payload) {
  const body = {
    vehicle_id: payload.vehicle_id,
    customer_name: payload.customer_name.trim(),
    customer_phone: payload.customer_phone.trim(),
    start_date: payload.start_date,
    end_date: payload.end_date,
  };

  const response = await api.post('/bookings/', body);
  return normalizeBooking(response.data.data);
}

/**
 * Transitions a booking status: PATCH /bookings/{id}/status/
 * @param {number|string} id
 * @param {'CONFIRMED' | 'CANCELLED' | 'COMPLETED'} nextStatus
 * @returns {Promise<object>}
 */
export async function updateBookingStatus(id, nextStatus) {
  const response = await api.patch(`/bookings/${id}/status/`, {
    status: nextStatus,
  });
  return normalizeBooking(response.data.data);
}

/**
 * Processes simulated Razorpay payment for a booking: POST /bookings/{id}/pay/
 * @param {number|string} bookingId
 * @param {{ auto_confirm?: boolean }} [payload]
 * @returns {Promise<{ booking: object|null, payment: object|null }>}
 */
export async function payBooking(bookingId, payload = { auto_confirm: true }) {
  const response = await api.post(`/bookings/${bookingId}/pay/`, payload);
  const data = response.data?.data || {};
  return {
    booking: data.booking ? normalizeBooking(data.booking) : null,
    payment: data.payment || null,
  };
}
