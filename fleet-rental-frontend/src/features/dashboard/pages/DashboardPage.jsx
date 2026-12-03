import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import AppShell from '../../../components/AppShell';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import KpiCard from '../../../components/KpiCard';
import { SkeletonCard } from '../../../components/Skeleton';
import { useAuth } from '../../../hooks/useAuth';
import { useAvailabilitySocket } from '../../../hooks/useAvailabilitySocket';
import { useHighlightIds } from '../../../hooks/useHighlightIds';
import { useToast } from '../../../hooks/useToast';
import { getErrorMessage } from '../../../utils/errors';
import { formatCurrency, formatNumber } from '../../../utils/format';
import { updateBookingStatus } from '../../bookings/bookingsService';
import IncentiveTable from '../../bookings/components/IncentiveTable';
import PayBookingDialog from '../../bookings/components/PayBookingDialog';
import BookingDetailModal from '../../superadmin/components/BookingDetailModal';
import CoordinatorLeaderboard from '../components/CoordinatorLeaderboard';
import { getManagerDashboardData } from '../dashboardService';
import styles from './DashboardPage.module.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [payTarget, setPayTarget] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const { highlightedIds, flashId } = useHighlightIds(2000);

  useEffect(() => {
    let active = true;
    getManagerDashboardData()
      .then((result) => {
        if (!active) return;
        setData(result);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleLiveEvent = useCallback(
    (event) => {
      if (event?.booking_id) flashId(event.booking_id);
      setReloadTick((t) => t + 1);
    },
    [flashId]
  );

  useAvailabilitySocket(handleLiveEvent);

  const triggerReload = () => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  };

  const handleStatusChange = async (booking, nextStatus) => {
    try {
      await updateBookingStatus(booking.id, nextStatus);
      const labelMap = {
        CONFIRMED: 'confirmed',
        COMPLETED: 'marked completed',
        CANCELLED: 'cancelled',
      };
      showToast({
        type: nextStatus === 'CANCELLED' ? 'info' : 'success',
        title: `Booking #${booking.id} ${labelMap[nextStatus] || 'updated'}`,
        message:
          nextStatus === 'CANCELLED'
            ? `${booking.registration_number} is available again.`
            : `${booking.model_name} (${booking.registration_number})`,
      });
      triggerReload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Status update failed',
        message: getErrorMessage(err),
      });
    }
  };

  const branchLabel = data?.branch_name || user?.branch_name || 'Assigned';
  const kpis = data?.kpis || {};
  const pendingApprovals = data?.pending_approvals || [];
  const recentBookings = data?.recent_bookings || [];
  const leaderboard = data?.coordinator_leaderboard || [];

  return (
    <AppShell title="Branch Dashboard">
      <div className={styles.page}>
        <div className={styles.topRow}>
          <div>
            <h2 className={styles.scopeTitle}>{branchLabel} Branch</h2>
            <p className={styles.scopeNote}>
              Fleet utilization, pending approvals, revenue, and coordinator incentives.
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={triggerReload}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>

        {error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Could not load dashboard"
            description={error}
            action={
              <Button variant="secondary" onClick={triggerReload}>
                Retry
              </Button>
            }
          />
        ) : (
          <>
            <section className={styles.kpiGrid} aria-label="Branch metrics">
              {loading && !data ? (
                Array.from({ length: 4 }).map((_, idx) => <SkeletonCard key={idx} />)
              ) : (
                <>
                  <KpiCard
                    label="Total Fleet"
                    value={Number(kpis.total_fleet || 0)}
                    formatter={formatNumber}
                    subtext={`${kpis.available_fleet ?? 0} available · ${kpis.maintenance_fleet ?? 0} maint · ${kpis.inactive_fleet ?? 0} inactive`}
                    progressLabel={`Utilization (${kpis.booked_vehicles_count ?? 0} booked)`}
                    progressPercent={Number(kpis.fleet_utilization_pct || 0)}
                  />
                  <KpiCard
                    label="Active Bookings"
                    value={Number(kpis.active_bookings || 0)}
                    formatter={formatNumber}
                    subtext={`${kpis.pending_bookings ?? 0} pending · ${kpis.confirmed_bookings ?? 0} confirmed · ${kpis.completed_bookings ?? 0} done`}
                  />
                  <KpiCard
                    label="Branch Revenue"
                    value={Number(kpis.total_revenue || 0)}
                    formatter={formatCurrency}
                    subtext={`Pending: ${formatCurrency(kpis.pending_revenue || 0)}`}
                  />
                  <KpiCard
                    label="Total Incentives"
                    value={Number(kpis.total_incentives || 0)}
                    formatter={formatCurrency}
                    subtext={`${kpis.total_bookings ?? 0} total · ${kpis.cancelled_bookings ?? 0} cancelled`}
                  />
                </>
              )}
            </section>

            <div className={styles.mainSplit}>
              <div className={styles.leftStack}>
                <IncentiveTable
                  bookings={pendingApprovals}
                  loading={loading && !data}
                  readOnly={false}
                  showTabs={false}
                  showPagination={false}
                  title="Pending approvals"
                  subtitle="Ordered by earliest start date (up to 10)"
                  highlightedIds={highlightedIds}
                  emptyTitle="No pending approvals"
                  emptyDescription="All branch bookings have been reviewed."
                  onStatusChange={handleStatusChange}
                  onPay={setPayTarget}
                  onView={(b) => setViewingId(b.id)}
                />

                <IncentiveTable
                  bookings={recentBookings}
                  loading={loading && !data}
                  readOnly={false}
                  showTabs={false}
                  showPagination={false}
                  title="Bookings & coordinator incentives"
                  subtitle={`Latest reservations in ${branchLabel}`}
                  headerAction={
                    <Link to="/manager/bookings" className={styles.linkBtn}>
                      View all bookings
                    </Link>
                  }
                  highlightedIds={highlightedIds}
                  onStatusChange={handleStatusChange}
                  onPay={setPayTarget}
                  onView={(b) => setViewingId(b.id)}
                />
              </div>

              <CoordinatorLeaderboard items={leaderboard} loading={loading} />
            </div>
          </>
        )}
      </div>

      <BookingDetailModal
        key={viewingId || 'closed'}
        open={Boolean(viewingId)}
        bookingId={viewingId}
        onClose={() => setViewingId(null)}
      />

      <PayBookingDialog
        booking={payTarget}
        onClose={() => setPayTarget(null)}
        onPaid={triggerReload}
      />
    </AppShell>
  );
}
