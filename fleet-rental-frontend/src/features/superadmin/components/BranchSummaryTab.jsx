import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarClock,
  Car,
  Eye,
  IndianRupee,
  RefreshCw,
} from 'lucide-react';
import Button from '../../../components/Button';
import ConfirmDialog from '../../../components/ConfirmDialog';
import EmptyState from '../../../components/EmptyState';
import KpiCard from '../../../components/KpiCard';
import Select from '../../../components/Select';
import { Skeleton, SkeletonCard } from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { useToast } from '../../../hooks/useToast';
import { getBranchSummary } from '../../../services/analyticsService';
import { getErrorMessage } from '../../../utils/errors';
import { formatCurrency, formatDateRange, formatNumber } from '../../../utils/format';
import { updateBookingStatus } from '../../bookings/bookingsService';
import BookingDetailModal from './BookingDetailModal';
import styles from './BranchSummaryTab.module.css';

export default function BranchSummaryTab({
  knownBranches = [],
  refreshSignal = 0,
  onChanged,
}) {
  const { showToast } = useToast();

  const [branch, setBranch] = useState('ALL');
  const [reloadTick, setReloadTick] = useState(0);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [busyId, setBusyId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [viewingBookingId, setViewingBookingId] = useState(null);

  useEffect(() => {
    let active = true;
    getBranchSummary(branch)
      .then((data) => {
        if (!active) return;
        setSummary(data);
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
  }, [branch, reloadTick, refreshSignal]);

  const branchOptions = [
    { value: 'ALL', label: 'All branches' },
    ...knownBranches.map((b) => ({ value: b, label: b })),
  ];

  const handleBranchChange = (nextBranch) => {
    setLoading(true);
    setError('');
    setBranch(nextBranch);
  };

  const triggerReload = () => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  };

  const handleTransition = async (booking, nextStatus) => {
    setBusyId(booking.id);
    try {
      await updateBookingStatus(booking.id, nextStatus);
      showToast({
        type: nextStatus === 'CANCELLED' ? 'info' : 'success',
        title: `Booking #${booking.id} updated`,
        message: `Status changed to ${nextStatus}.`,
      });
      triggerReload();
      onChanged?.();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Status update failed',
        message: getErrorMessage(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    await handleTransition(target, 'CANCELLED');
    setCancelTarget(null);
  };

  if (error) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Could not load branch summary"
        description={error}
        action={
          <Button variant="secondary" onClick={triggerReload}>
            Retry
          </Button>
        }
      />
    );
  }

  const totalFleet =
    summary?.total_fleet ??
    summary?.fleet_summary?.total_vehicles ??
    summary?.total_vehicles ??
    0;
  const availableFleet =
    summary?.available_fleet ??
    summary?.fleet_summary?.available_vehicles ??
    summary?.available_vehicles ??
    0;
  const utilizationPct =
    summary?.fleet_utilization_pct ??
    summary?.fleet_summary?.fleet_utilization_pct ??
    0;
  const activeBookings =
    summary?.active_bookings ??
    summary?.bookings_summary?.active_bookings ??
    0;
  const totalBookings =
    summary?.total_bookings ??
    summary?.bookings_summary?.total_bookings ??
    0;
  const totalRevenue =
    summary?.total_revenue ?? summary?.financial_summary?.total_revenue ?? 0;
  const pendingRevenue =
    summary?.pending_revenue ?? summary?.financial_summary?.pending_revenue ?? 0;
  const totalIncentives =
    summary?.total_incentives ?? summary?.financial_summary?.total_incentives ?? 0;

  const pendingApprovalsList = Array.isArray(summary?.pending_approvals)
    ? summary.pending_approvals
    : [];
  const pendingApprovalsCount = Array.isArray(summary?.pending_approvals)
    ? summary.pending_approvals.length
    : Number(summary?.pending_approvals || 0);

  const leaderboard = summary?.coordinator_leaderboard || [];
  const recentBookings = summary?.recent_bookings || [];

  const maxIncentive = leaderboard.reduce(
    (max, item) =>
      Math.max(max, Number(item.total_incentive ?? item.incentive_total ?? 0)),
    0
  );

  return (
    <div className={styles.section}>
      <div className={styles.scopeBar}>
        <div className={styles.scopeInfo}>
          <div className={styles.scopeTitle}>
            {branch === 'ALL'
              ? 'Branch Summary — All branches'
              : `Branch Summary — ${branch}`}
          </div>
          <div className={styles.scopeSub}>
            Utilization, pending approvals, coordinator leaderboard, and recent bookings
          </div>
        </div>

        <div className={styles.scopeControls}>
          <div className={styles.branchSelectWrap}>
            <Select
              aria-label="Select branch for branch summary"
              options={branchOptions}
              value={branch}
              onChange={(e) => handleBranchChange(e.target.value)}
            />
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
      </div>

      <section className={styles.kpiGrid} aria-label="Branch KPIs">
        {loading && !summary ? (
          Array.from({ length: 4 }).map((_, idx) => <SkeletonCard key={idx} />)
        ) : (
          <>
            <KpiCard
              label="Branch Fleet"
              value={Number(totalFleet)}
              formatter={formatNumber}
              subtext={`${availableFleet} available`}
              icon={Car}
              progressLabel="Fleet utilization"
              progressPercent={Number(utilizationPct)}
            />
            <KpiCard
              label="Active Bookings"
              value={Number(activeBookings)}
              formatter={formatNumber}
              subtext={`${totalBookings} total · ${pendingApprovalsCount} pending approvals`}
              icon={CalendarClock}
            />
            <KpiCard
              label="Branch Revenue"
              value={Number(totalRevenue)}
              formatter={formatCurrency}
              subtext={`Pending revenue: ${formatCurrency(pendingRevenue)}`}
              icon={IndianRupee}
            />
            <KpiCard
              label="Total Incentives"
              value={Number(totalIncentives)}
              formatter={formatCurrency}
              subtext="Coordinator commissions"
              icon={Award}
            />
          </>
        )}
      </section>

      <div className={styles.splitGrid}>
        <section className={styles.card} aria-label="Pending approvals">
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Pending approvals</h2>
              <p className={styles.cardSub}>
                Bookings awaiting confirmation across selected branch scope
              </p>
            </div>
          </div>

          {loading && !summary ? (
            <div className={styles.cardBody}>
              <Skeleton height={120} />
            </div>
          ) : pendingApprovalsList.length === 0 ? (
            <div className={styles.emptyInline}>
              {pendingApprovalsCount > 0
                ? `${pendingApprovalsCount} pending approvals recorded (view in Bookings tab).`
                : 'No pending approvals in this branch scope.'}
            </div>
          ) : (
            <div className={styles.scrollWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.stickyCol}>ID</th>
                    <th>Vehicle</th>
                    <th>Customer</th>
                    <th>Dates</th>
                    <th className={styles.numeric}>Amount</th>
                    <th className={styles.numeric}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingApprovalsList.map((booking) => {
                    const isBusy = busyId === booking.id;
                    return (
                      <tr key={booking.id}>
                        <td className={`${styles.stickyCol} ${styles.mono}`}>
                          #{booking.id}
                        </td>
                        <td>
                          <div>{booking.model_name}</div>
                          <div className={`${styles.sub} ${styles.mono}`}>
                            {booking.registration_number} · {booking.branch_name}
                          </div>
                        </td>
                        <td>
                          <div>{booking.customer_name}</div>
                          <div className={styles.sub}>{booking.coordinator_name}</div>
                        </td>
                        <td>{formatDateRange(booking.start_date, booking.end_date)}</td>
                        <td className={styles.numeric}>
                          {formatCurrency(booking.total_amount)}
                        </td>
                        <td className={styles.numeric}>
                          <div className={styles.actionsCell}>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Eye}
                              onClick={() => setViewingBookingId(booking.id)}
                              aria-label={`View booking ${booking.id}`}
                            >
                              View
                            </Button>
                            <Button
                              size="sm"
                              disabled={isBusy}
                              loading={isBusy}
                              onClick={() => handleTransition(booking, 'CONFIRMED')}
                            >
                              Confirm
                            </Button>
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setCancelTarget(booking)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={styles.card} aria-label="Branch coordinator leaderboard">
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Coordinator leaderboard</h2>
              <p className={styles.cardSub}>Incentives &amp; bookings in scope</p>
            </div>
          </div>

          <div className={styles.cardBody}>
            {loading && !summary ? (
              <div className={styles.leaderList}>
                <Skeleton height={34} />
                <Skeleton height={34} />
                <Skeleton height={34} />
              </div>
            ) : leaderboard.length === 0 ? (
              <div className={styles.emptyInline}>No coordinator activity found.</div>
            ) : (
              <ol className={styles.leaderList}>
                {leaderboard.map((item, idx) => {
                  const incentive = Number(
                    item.total_incentive ?? item.incentive_total ?? 0
                  );
                  const pct =
                    maxIncentive > 0 ? Math.round((incentive / maxIncentive) * 100) : 0;
                  const totalCount = item.total_bookings ?? item.bookings_count ?? 0;

                  return (
                    <li
                      key={item.coordinator_id || item.name || idx}
                      className={styles.leaderItem}
                    >
                      <div className={styles.leaderTop}>
                        <div className={styles.leaderIdentity}>
                          <span className={styles.rank}>{idx + 1}</span>
                          <span className={styles.leaderName}>
                            {item.name || item.coordinator_name}
                          </span>
                        </div>
                        <span className={styles.leaderAmount}>
                          {formatCurrency(incentive)}
                        </span>
                      </div>
                      <div className={styles.leaderMeta}>
                        <span>
                          {item.branch_name || '—'} · {totalCount}{' '}
                          {totalCount === 1 ? 'booking' : 'bookings'}
                        </span>
                        {item.total_revenue !== undefined && (
                          <span>Rev {formatCurrency(item.total_revenue)}</span>
                        )}
                      </div>
                      <div className={styles.barTrack} aria-hidden="true">
                        <div className={styles.barFill} style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>
      </div>

      <section className={styles.card} aria-label="Branch recent bookings">
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Recent branch bookings</h2>
            <p className={styles.cardSub}>Latest reservations returned by branch summary</p>
          </div>
        </div>

        {loading && !summary ? (
          <div className={styles.cardBody}>
            <Skeleton height={120} />
          </div>
        ) : recentBookings.length === 0 ? (
          <div className={styles.emptyInline}>No recent bookings found.</div>
        ) : (
          <div className={styles.scrollWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.stickyCol}>ID</th>
                  <th>Vehicle</th>
                  <th>Customer</th>
                  <th>Coordinator</th>
                  <th>Dates</th>
                  <th className={styles.numeric}>Amount</th>
                  <th>Status</th>
                  <th className={styles.numeric}>Detail</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className={`${styles.stickyCol} ${styles.mono}`}>
                      #{booking.id}
                    </td>
                    <td>
                      <div>{booking.model_name}</div>
                      <div className={`${styles.sub} ${styles.mono}`}>
                        {booking.registration_number} · {booking.branch_name}
                      </div>
                    </td>
                    <td>{booking.customer_name}</td>
                    <td>{booking.coordinator_name}</td>
                    <td>{formatDateRange(booking.start_date, booking.end_date)}</td>
                    <td className={styles.numeric}>
                      {formatCurrency(booking.total_amount)}
                    </td>
                    <td>
                      <StatusBadge status={booking.status} />
                    </td>
                    <td className={styles.numeric}>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Eye}
                        onClick={() => setViewingBookingId(booking.id)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <BookingDetailModal
        key={viewingBookingId || 'closed'}
        open={Boolean(viewingBookingId)}
        bookingId={viewingBookingId}
        onClose={() => setViewingBookingId(null)}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel booking?"
        description={
          cancelTarget
            ? `Cancel booking #${cancelTarget.id} for ${cancelTarget.customer_name} (${cancelTarget.registration_number})?`
            : ''
        }
        confirmLabel="Cancel booking"
        confirmVariant="danger"
        loading={Boolean(cancelTarget && busyId === cancelTarget.id)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
