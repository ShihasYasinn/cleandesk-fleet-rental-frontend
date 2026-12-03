import { getBranchSummary } from '../../services/analyticsService';

/**
 * Fetches the Branch Manager dashboard from GET /analytics/branch-summary/
 * (auto-scoped by the backend to the authenticated manager's branch).
 *
 * @returns {Promise<{
 *   branch_name: string,
 *   kpis: object,
 *   branches: object[],
 *   coordinator_leaderboard: object[],
 *   pending_approvals: object[],
 *   recent_bookings: object[]
 * }>}
 */
export async function getManagerDashboardData() {
  const data = await getBranchSummary();
  return {
    branch_name: data.branch_name || '',
    kpis: data.kpis || {},
    branches: Array.isArray(data.branches) ? data.branches : [],
    coordinator_leaderboard: Array.isArray(data.coordinator_leaderboard)
      ? data.coordinator_leaderboard
      : [],
    pending_approvals: Array.isArray(data.pending_approvals)
      ? data.pending_approvals
      : [],
    recent_bookings: Array.isArray(data.recent_bookings)
      ? data.recent_bookings
      : [],
  };
}
