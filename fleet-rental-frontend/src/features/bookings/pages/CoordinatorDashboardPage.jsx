import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import AppShell from '../../../components/AppShell';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import KpiCard from '../../../components/KpiCard';
import { Skeleton, SkeletonCard } from '../../../components/Skeleton';
import { useAuth } from '../../../hooks/useAuth';
import { useAvailabilitySocket } from '../../../hooks/useAvailabilitySocket';
import { useHighlightIds } from '../../../hooks/useHighlightIds';
import { getCoordinatorDashboard } from '../../../services/analyticsService';
import { getErrorMessage } from '../../../utils/errors';
import { formatCurrency, formatNumber } from '../../../utils/format';
import BookingDetailModal from '../../superadmin/components/BookingDetailModal';
import IncentiveTable from '../components/IncentiveTable';
import PayBookingDialog from '../components/PayBookingDialog';
import styles from './CoordinatorDashboardPage.module.css';

export default function CoordinatorDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [viewingId, setViewingId] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const { highlightedIds, flashId } = useHighlightIds(2000);

  useEffect(() => {
    let active = true;
    getCoordinatorDashboard()
      .then((res) => {
        if (!active) return;
        setData(res);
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

  const coord = data?.coordinator || user;
  const kpis = data?.kpis || {};
  const fleetOverview = data?.fleet_overview || {};
  const branches = fleetOverview.branches || [];
  const recentBookings = data?.my_recent_bookings || [];

  return (
    <AppShell title="Coordinator Dashboard">
      <div className={styles.page}>
        <div className={styles.topRow}>
          <div>
            <h2 className={styles.title}>
              {coord?.name
                ? `${coord.name} · ${coord.branch_name}`
                : 'Coordinator Workspace'}
            </h2>
            <p className={styles.subtitle}>
              Your bookings, earned incentives, and live cross-branch vehicle availability.
            </p>
          </div>

          <div className={styles.topActions}>
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={triggerReload}
              disabled={loading}
            >
              Refresh
            </Button>
            <Button size="sm" onClick={() => navigate('/coordinator/fleet')}>
              Explore Fleet
            </Button>
          </div>
        </div>

        {error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Could not load coordinator dashboard"
            description={error}
            action={
              <Button variant="secondary" onClick={triggerReload}>
                Retry
              </Button>
            }
          />
        ) : (
          <>
            <section className={styles.kpiGrid} aria-label="Coordinator metrics">
              {loading && !data ? (
                Array.from({ length: 4 }).map((_, idx) => <SkeletonCard key={idx} />)
              ) : (
                <>
                  <KpiCard
                    label="My Bookings"
                    value={Number(kpis.my_total_bookings || 0)}
                    formatter={formatNumber}
                    subtext={`${kpis.my_active_bookings ?? 0} active · ${kpis.my_pending_bookings ?? 0} pending · ${kpis.my_confirmed_bookings ?? 0} confirmed`}
                  />
                  <KpiCard
                    label="Booking Value"
                    value={Number(kpis.my_total_booking_value || 0)}
                    formatter={formatCurrency}
                    subtext={`Pending pipeline: ${formatCurrency(kpis.my_pending_booking_value || 0)}`}
                  />
                  <KpiCard
                    label="Earned Incentive"
                    value={Number(kpis.my_earned_incentive || 0)}
                    formatter={formatCurrency}
                    subtext={`Pending incentive: ${formatCurrency(kpis.my_pending_incentive || 0)}`}
                  />
                  <KpiCard
                    label="Available Today"
                    value={Number(fleetOverview.available_today_count || 0)}
                    formatter={formatNumber}
                    subtext={`${fleetOverview.available_status_vehicles ?? 0} ready / ${fleetOverview.total_vehicles ?? 0} total · ${fleetOverview.maintenance_vehicles ?? 0} maint`}
                  />
                </>
              )}
            </section>

            <div className={styles.mainSplit}>
              <IncentiveTable
                bookings={recentBookings}
                loading={loading && !data}
                readOnly
                showTabs={false}
                showPagination={false}
                showCoordinatorColumn={false}
                showBranchColumn
                title="My recent bookings"
                subtitle={`Latest 10 reservations (${kpis.my_completed_bookings ?? 0} completed, ${kpis.my_cancelled_bookings ?? 0} cancelled)`}
                headerAction={
                  <Link to="/coordinator/bookings" className={styles.linkBtn}>
                    View all bookings
                  </Link>
                }
                highlightedIds={highlightedIds}
                emptyTitle="No bookings created yet"
                emptyDescription="Browse the fleet to create your first reservation."
                onPay={setPayTarget}
                onView={(b) => setViewingId(b.id)}
              />

              <section className={styles.card} aria-label="Cross-branch fleet overview">
                <div className={styles.cardHeader}>
                  <div>
                    <h2 className={styles.cardTitle}>Branch fleet overview</h2>
                    <p className={styles.cardSub}>
                      Click a branch to explore and book vehicles
                    </p>
                  </div>
                </div>

                {loading && !data ? (
                  <div style={{ padding: 16 }}>
                    <Skeleton height={140} />
                  </div>
                ) : branches.length === 0 ? (
                  <div className={styles.emptyInline}>No branch fleet data available.</div>
                ) : (
                  <div className={styles.branchList}>
                    {branches.map((b) => {
                      const total = Number(b.total_vehicles || 0);
                      const avail = Number(b.available_vehicles || 0);
                      const pct = total > 0 ? Math.round((avail / total) * 100) : 0;
                      return (
                        <div key={b.branch_name} className={styles.branchItem}>
                          <div className={styles.branchTop}>
                            <Link
                              to={`/coordinator/fleet?branch_name=${encodeURIComponent(b.branch_name)}`}
                              className={styles.branchLink}
                            >
                              {b.branch_name}
                            </Link>
                            <span className={styles.branchCounts}>
                              {avail} / {total} available
                            </span>
                          </div>
                          <div className={styles.barTrack} aria-hidden="true">
                            <div className={styles.barFill} style={{ width: `${pct}%` }} />
                          </div>
                          <div className={styles.sub}>
                            {b.maintenance_vehicles ?? 0} in maintenance
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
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
