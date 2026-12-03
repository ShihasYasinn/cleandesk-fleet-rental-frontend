import { normalizeBooking } from '../features/bookings/bookingsService';
import api from './api';

/**
 * Fetches the Superadmin analytics dashboard from GET /analytics/superadmin-dashboard/.
 * Pass a branch_name to drill down all metrics to that branch, or omit/pass 'ALL' for org-wide totals.
 *
 * @param {string} [branchName]
 * @returns {Promise<object>}
 */
export async function getSuperadminDashboard(branchName = '') {
  const cleanBranch =
    branchName && branchName !== 'ALL' ? branchName.trim() : '';
  const params = cleanBranch ? { branch_name: cleanBranch } : undefined;

  const response = await api.get('/analytics/superadmin-dashboard/', { params });
  const data = response.data?.data || {};

  return {
    ...data,
    recent_bookings: Array.isArray(data.recent_bookings)
      ? data.recent_bookings.map(normalizeBooking)
      : [],
  };
}

/**
 * Fetches branch KPIs, fleet_utilization_pct, coordinator_leaderboard,
 * pending_approvals, and recent_bookings from GET /analytics/branch-summary/.
 *
 * @param {string} [branchName]
 * @returns {Promise<object>}
 */
export async function getBranchSummary(branchName = '') {
  const cleanBranch =
    branchName && branchName !== 'ALL' ? branchName.trim() : '';
  const params = cleanBranch ? { branch_name: cleanBranch } : undefined;

  const response = await api.get('/analytics/branch-summary/', { params });
  const data = response.data?.data || {};

  return {
    ...data,
    pending_approvals: Array.isArray(data.pending_approvals)
      ? data.pending_approvals.map(normalizeBooking)
      : data.pending_approvals,
    recent_bookings: Array.isArray(data.recent_bookings)
      ? data.recent_bookings.map(normalizeBooking)
      : [],
  };
}

/**
 * Fetches the Booking Coordinator dashboard from GET /analytics/coordinator-dashboard/.
 * Automatically scoped to the logged-in coordinator + cross-branch fleet summary.
 * @returns {Promise<object>}
 */
export async function getCoordinatorDashboard() {
  const response = await api.get('/analytics/coordinator-dashboard/');
  const data = response.data?.data || {};

  return {
    ...data,
    my_recent_bookings: Array.isArray(data.my_recent_bookings)
      ? data.my_recent_bookings.map(normalizeBooking)
      : [],
  };
}

/**
 * Alias to GET /analytics/branch-summary/ for Branch Manager view.
 * @param {string} [branchName]
 * @returns {Promise<object>}
 */
export async function getManagerDashboard(branchName = '') {
  const cleanBranch =
    branchName && branchName !== 'ALL' ? branchName.trim() : '';
  const params = cleanBranch ? { branch_name: cleanBranch } : undefined;

  const response = await api.get('/analytics/manager-dashboard/', { params });
  const data = response.data?.data || {};

  return {
    ...data,
    pending_approvals: Array.isArray(data.pending_approvals)
      ? data.pending_approvals.map(normalizeBooking)
      : data.pending_approvals,
    recent_bookings: Array.isArray(data.recent_bookings)
      ? data.recent_bookings.map(normalizeBooking)
      : [],
  };
}
