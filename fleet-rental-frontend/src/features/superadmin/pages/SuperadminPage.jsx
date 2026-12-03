import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart3, Building2, CalendarCheck, Car, Users } from 'lucide-react';
import AppShell from '../../../components/AppShell';
import { useAvailabilitySocket } from '../../../hooks/useAvailabilitySocket';
import { getSuperadminDashboard } from '../../../services/analyticsService';
import { getErrorMessage } from '../../../utils/errors';
import BookingsOversightTab from '../components/BookingsOversightTab';
import BranchSummaryTab from '../components/BranchSummaryTab';
import FleetOversightTab from '../components/FleetOversightTab';
import SuperadminOverviewTab from '../components/SuperadminOverviewTab';
import UsersTab from '../components/UsersTab';
import styles from './SuperadminPage.module.css';

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'branch-summary', label: 'Branch Summary', icon: Building2 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'fleet', label: 'Fleet', icon: Car },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
];

export default function SuperadminPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const paramTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === paramTab) ? paramTab : 'overview';

  const [branchFilter, setBranchFilter] = useState('ALL');
  const [knownBranches, setKnownBranches] = useState([]);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  useEffect(() => {
    let active = true;
    getSuperadminDashboard(branchFilter)
      .then((data) => {
        if (!active) return;
        setDashboard(data);
        setDashboardError('');
        setDashboardLoading(false);

        const incomingBranches = (data.branch_breakdown || [])
          .map((b) => b.branch_name)
          .filter(Boolean);
        if (incomingBranches.length > 0) {
          setKnownBranches((prev) =>
            Array.from(new Set([...prev, ...incomingBranches])).sort()
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        setDashboardError(getErrorMessage(err));
        setDashboardLoading(false);
      });

    return () => {
      active = false;
    };
  }, [branchFilter, refreshSignal]);

  const handleLiveEvent = useCallback(() => {
    setRefreshSignal((s) => s + 1);
  }, []);

  useAvailabilitySocket(handleLiveEvent);

  const handleSelectTab = (tabId) => {
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const handleBranchChange = (nextBranch) => {
    setDashboardLoading(true);
    setDashboardError('');
    setBranchFilter(nextBranch);
  };

  const bumpRefresh = () => {
    setDashboardLoading(true);
    setDashboardError('');
    setRefreshSignal((s) => s + 1);
  };

  return (
    <AppShell title="Superadmin Dashboard">
      <div className={styles.page}>
        <div className={styles.tabBar} role="tablist" aria-label="Superadmin sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const badgeCount =
              tab.id === 'users'
                ? dashboard?.users_summary?.total_users
                : tab.id === 'fleet'
                  ? dashboard?.fleet_summary?.total_vehicles
                  : tab.id === 'bookings'
                    ? dashboard?.bookings_summary?.total_bookings
                    : null;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.tabBtn} ${isActive ? styles.tabActive : ''}`.trim()}
                onClick={() => handleSelectTab(tab.id)}
              >
                <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>{tab.label}</span>
                {typeof badgeCount === 'number' && (
                  <span className={styles.tabBadge}>{badgeCount}</span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'overview' && (
          <SuperadminOverviewTab
            dashboard={dashboard}
            loading={dashboardLoading}
            error={dashboardError}
            branchFilter={branchFilter}
            knownBranches={knownBranches}
            onBranchChange={handleBranchChange}
            onRefresh={bumpRefresh}
            onNavigateTab={handleSelectTab}
          />
        )}

        {activeTab === 'branch-summary' && (
          <BranchSummaryTab
            knownBranches={knownBranches}
            refreshSignal={refreshSignal}
            onChanged={bumpRefresh}
          />
        )}

        {activeTab === 'users' && <UsersTab onUsersChanged={bumpRefresh} />}

        {activeTab === 'fleet' && (
          <FleetOversightTab
            knownBranches={knownBranches}
            refreshSignal={refreshSignal}
            onFleetChanged={bumpRefresh}
          />
        )}

        {activeTab === 'bookings' && (
          <BookingsOversightTab
            knownBranches={knownBranches}
            refreshSignal={refreshSignal}
            onBookingsChanged={bumpRefresh}
          />
        )}
      </div>
    </AppShell>
  );
}
