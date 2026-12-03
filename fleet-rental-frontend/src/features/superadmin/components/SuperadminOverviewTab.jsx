import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck,
  Car,
  Eye,
  IndianRupee,
  RefreshCw,
  Users,
} from 'lucide-react';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import KpiCard from '../../../components/KpiCard';
import Select from '../../../components/Select';
import { Skeleton, SkeletonCard } from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { formatCurrency, formatDateRange, formatNumber } from '../../../utils/format';
import BookingDetailModal from './BookingDetailModal';
import styles from './SuperadminOverviewTab.module.css';

const CATEGORY_ORDER = [
  { key: 'SEDAN', label: 'Sedan' },
  { key: 'SUV', label: 'SUV' },
  { key: 'COMMERCIAL', label: 'Commercial' },
  { key: 'LUXURY', label: 'Luxury' },
];

export default function SuperadminOverviewTab({
  dashboard,
  loading = false,
  error = '',
  branchFilter = 'ALL',
  knownBranches = [],
  onBranchChange,
  onRefresh,
  onNavigateTab,
}) {
  const [viewingBookingId, setViewingBookingId] = useState(null);

  const branchOptions = [
    { value: 'ALL', label: 'All branches' },
    ...knownBranches.map((b) => ({ value: b, label: b })),
  ];

  if (error) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Could not load superadmin dashboard"
        description={error}
        action={
          <Button variant="secondary" onClick={onRefresh}>
            Retry
          </Button>
        }
      />
    );
  }

  const users = dashboard?.users_summary || {};
  const fleet = dashboard?.fleet_summary || {};
  const bookings = dashboard?.bookings_summary || {};
  const financial = dashboard?.financial_summary || {};
  const branchBreakdown = dashboard?.branch_breakdown || [];
  const leaderboard = dashboard?.coordinator_leaderboard || [];
  const recentBookings = dashboard?.recent_bookings || [];

  const maxCategoryCount = CATEGORY_ORDER.reduce(
    (max, item) => Math.max(max, Number(fleet.by_category?.[item.key] || 0)),
    0
  );

  const maxLeaderboardIncentive = leaderboard.reduce(
    (max, item) => Math.max(max, Number(item.total_incentive || 0)),
    0
  );

  const activeBranchLabel =
    dashboard?.branch_filter || (branchFilter !== 'ALL' ? branchFilter : '');

  return (
    <div className={styles.section}>
      <div className={styles.scopeBar}>
        <div className={styles.scopeInfo}>
          <Building2 size={16} strokeWidth={1.75} aria-hidden="true" />
          <span className={styles.scopeTitle}>
            {activeBranchLabel
              ? `Branch drill-down: ${activeBranchLabel}`
              : 'Organization-wide overview across all branches'}
          </span>
          {activeBranchLabel && (
            <span className={styles.scopePill}>{activeBranchLabel}</span>
          )}
        </div>

        <div className={styles.scopeControls}>
          <div className={styles.branchSelectWrap}>
            <Select
              aria-label="Filter dashboard by branch"
              options={branchOptions}
              value={branchFilter}
              onChange={(e) => onBranchChange(e.target.value)}
            />
          </div>

          {branchFilter !== 'ALL' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onBranchChange('ALL')}
            >
              Clear branch
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={onRefresh}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      <section className={styles.kpiGrid} aria-label="Superadmin KPIs">
        {loading && !dashboard ? (
          Array.from({ length: 4 }).map((_, idx) => <SkeletonCard key={idx} />)
        ) : (
          <>
            <KpiCard
              label="Total Revenue"
              value={Number(financial.total_revenue || 0)}
              formatter={formatCurrency}
              subtext={`Pending ${formatCurrency(financial.pending_revenue)} · Incentives ${formatCurrency(financial.total_incentives)}`}
              icon={IndianRupee}
            />
            <KpiCard
              label="Fleet Vehicles"
              value={Number(fleet.total_vehicles || 0)}
              formatter={formatNumber}
              subtext={`${fleet.available_vehicles ?? 0} available · ${fleet.maintenance_vehicles ?? 0} maint · ${fleet.inactive_vehicles ?? 0} inactive`}
              icon={Car}
              progressLabel={`Utilization (${fleet.booked_vehicles_count ?? 0} booked)`}
              progressPercent={Number(fleet.fleet_utilization_pct || 0)}
            />
            <KpiCard
              label="Bookings"
              value={Number(bookings.total_bookings || 0)}
              formatter={formatNumber}
              subtext={`${bookings.active_bookings ?? 0} active (${bookings.pending_bookings ?? 0} pending · ${bookings.confirmed_bookings ?? 0} confirmed)`}
              icon={CalendarCheck}
            />
            <KpiCard
              label="Users"
              value={Number(users.total_users || 0)}
              formatter={formatNumber}
              subtext={`${users.active_users ?? 0} active · ${users.managers_count ?? 0} mgr · ${users.coordinators_count ?? 0} coord · ${users.superusers_count ?? 0} super`}
              icon={Users}
            />
          </>
        )}
      </section>

      <div className={styles.summaryGrid}>
        <section className={styles.card} aria-label="Fleet by category">
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Fleet by category</h2>
              <p className={styles.cardSub}>Vehicle distribution in current scope</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigateTab?.('fleet')}
            >
              Manage fleet <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>

          {loading && !dashboard ? (
            <div className={styles.categoryList}>
              <Skeleton height={22} />
              <Skeleton height={22} />
              <Skeleton height={22} />
              <Skeleton height={22} />
            </div>
          ) : (
            <div className={styles.categoryList}>
              {CATEGORY_ORDER.map(({ key, label }) => {
                const count = Number(fleet.by_category?.[key] || 0);
                const pct =
                  maxCategoryCount > 0 ? Math.round((count / maxCategoryCount) * 100) : 0;
                return (
                  <div key={key} className={styles.categoryRow}>
                    <span className={styles.categoryLabel}>{label}</span>
                    <div className={styles.barTrack} aria-hidden="true">
                      <div className={styles.barFill} style={{ width: `${pct}%` }} />
                    </div>
                    <span className={styles.categoryCount}>{formatNumber(count)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className={styles.card} aria-label="Financial and booking summary">
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Financials &amp; booking states</h2>
              <p className={styles.cardSub}>Revenue, pending pipeline, and incentives</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigateTab?.('users')}
            >
              Manage users <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>

          {loading && !dashboard ? (
            <Skeleton height={86} />
          ) : (
            <>
              <div className={styles.metricPairs}>
                <div className={styles.metricTile}>
                  <span className={styles.metricTileLabel}>Total revenue</span>
                  <span className={styles.metricTileVal}>
                    {formatCurrency(financial.total_revenue)}
                  </span>
                </div>
                <div className={styles.metricTile}>
                  <span className={styles.metricTileLabel}>Pending revenue</span>
                  <span className={styles.metricTileVal}>
                    {formatCurrency(financial.pending_revenue)}
                  </span>
                </div>
                <div className={styles.metricTile}>
                  <span className={styles.metricTileLabel}>Total incentives</span>
                  <span className={styles.metricTileVal}>
                    {formatCurrency(financial.total_incentives)}
                  </span>
                </div>
              </div>

              <div className={styles.statusCounts}>
                <span className={styles.statusChip}>
                  Pending: <strong>{bookings.pending_bookings ?? 0}</strong>
                </span>
                <span className={styles.statusChip}>
                  Confirmed: <strong>{bookings.confirmed_bookings ?? 0}</strong>
                </span>
                <span className={styles.statusChip}>
                  Completed: <strong>{bookings.completed_bookings ?? 0}</strong>
                </span>
                <span className={styles.statusChip}>
                  Cancelled: <strong>{bookings.cancelled_bookings ?? 0}</strong>
                </span>
              </div>
            </>
          )}
        </section>
      </div>

      <section className={styles.tableCard} aria-label="Branch breakdown">
        <div className={styles.tableHeader}>
          <div>
            <h2 className={styles.cardTitle}>Branch breakdown</h2>
            <p className={styles.cardSub}>
              Click a branch name to drill down all dashboard metrics to that branch
            </p>
          </div>
        </div>

        {loading && !dashboard ? (
          <div style={{ padding: 16 }}>
            <Skeleton height={120} />
          </div>
        ) : branchBreakdown.length === 0 ? (
          <div className={styles.emptyInline}>No branch metrics available.</div>
        ) : (
          <div className={styles.scrollWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.stickyCol}>Branch</th>
                  <th className={styles.numeric}>Fleet</th>
                  <th className={styles.numeric}>Available</th>
                  <th className={styles.numeric}>Booked</th>
                  <th className={styles.numeric}>Utilization</th>
                  <th className={styles.numeric}>Active / Total</th>
                  <th className={styles.numeric}>Revenue</th>
                  <th className={styles.numeric}>Incentives</th>
                </tr>
              </thead>
              <tbody>
                {branchBreakdown.map((row) => {
                  const pct = Math.max(
                    0,
                    Math.min(100, Number(row.fleet_utilization_pct || 0))
                  );
                  return (
                    <tr key={row.branch_name}>
                      <td className={styles.stickyCol}>
                        <button
                          type="button"
                          className={styles.branchLinkBtn}
                          onClick={() => onBranchChange(row.branch_name)}
                        >
                          {row.branch_name}
                        </button>
                      </td>
                      <td className={styles.numeric}>{formatNumber(row.total_fleet)}</td>
                      <td className={styles.numeric}>
                        {formatNumber(row.available_fleet)}
                      </td>
                      <td className={styles.numeric}>
                        {formatNumber(row.booked_vehicles_count)}
                      </td>
                      <td className={styles.numeric}>
                        <div className={styles.utilCell}>
                          <div className={styles.utilTrack} aria-hidden="true">
                            <div
                              className={styles.barFill}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span>{pct.toFixed(1)}%</span>
                        </div>
                      </td>
                      <td className={styles.numeric}>
                        {formatNumber(row.active_bookings)} /{' '}
                        {formatNumber(row.total_bookings)}
                      </td>
                      <td className={styles.numeric}>
                        {formatCurrency(row.total_revenue)}
                      </td>
                      <td className={styles.numeric}>
                        {formatCurrency(row.total_incentives)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className={styles.bottomSplit}>
        <section className={styles.tableCard} aria-label="Recent bookings">
          <div className={styles.tableHeader}>
            <div>
              <h2 className={styles.cardTitle}>Recent bookings</h2>
              <p className={styles.cardSub}>Latest reservations across selected scope</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigateTab?.('bookings')}
            >
              View all <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>

          {loading && !dashboard ? (
            <div style={{ padding: 16 }}>
              <Skeleton height={140} />
            </div>
          ) : recentBookings.length === 0 ? (
            <div className={styles.emptyInline}>No recent bookings found.</div>
          ) : (
            <div className={styles.scrollWrap}>
              <table className={styles.table} style={{ minWidth: 660 }}>
                <thead>
                  <tr>
                    <th className={styles.stickyCol}>ID</th>
                    <th>Vehicle</th>
                    <th>Customer</th>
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
                      <td>
                        <div>{booking.customer_name}</div>
                        <div className={styles.sub}>{booking.coordinator_name}</div>
                      </td>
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
                          aria-label={`View booking ${booking.id}`}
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

        <section className={styles.card} aria-label="Coordinator leaderboard">
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Coordinator leaderboard</h2>
              <p className={styles.cardSub}>Ranked by total coordinator incentive</p>
            </div>
          </div>

          {loading && !dashboard ? (
            <div className={styles.leaderList}>
              <Skeleton height={36} />
              <Skeleton height={36} />
              <Skeleton height={36} />
            </div>
          ) : leaderboard.length === 0 ? (
            <div className={styles.emptyInline}>No coordinator activity recorded.</div>
          ) : (
            <ol className={styles.leaderList}>
              {leaderboard.map((item, idx) => {
                const pct =
                  maxLeaderboardIncentive > 0
                    ? Math.round(
                        (Number(item.total_incentive || 0) /
                          maxLeaderboardIncentive) *
                          100
                      )
                    : 0;
                return (
                  <li key={item.coordinator_id} className={styles.leaderItem}>
                    <div className={styles.leaderTop}>
                      <div className={styles.leaderIdentity}>
                        <span className={styles.rank}>{idx + 1}</span>
                        <span className={styles.leaderName}>{item.name}</span>
                      </div>
                      <span className={styles.leaderAmount}>
                        {formatCurrency(item.total_incentive)}
                      </span>
                    </div>
                    <div className={styles.leaderMeta}>
                      <span>
                        {item.branch_name} · {item.confirmed_or_completed_bookings}/
                        {item.total_bookings} confirmed/done
                      </span>
                      <span>Rev {formatCurrency(item.total_revenue)}</span>
                    </div>
                    <div className={styles.barTrack} aria-hidden="true">
                      <div className={styles.barFill} style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>

      <BookingDetailModal
        key={viewingBookingId || 'closed'}
        open={Boolean(viewingBookingId)}
        bookingId={viewingBookingId}
        onClose={() => setViewingBookingId(null)}
      />
    </div>
  );
}
