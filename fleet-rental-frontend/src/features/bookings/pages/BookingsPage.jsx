import { useCallback, useEffect, useId, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import AppShell from '../../../components/AppShell';
import Button from '../../../components/Button';
import DateRangePicker from '../../../components/DateRangePicker';
import EmptyState from '../../../components/EmptyState';
import Input from '../../../components/Input';
import Select from '../../../components/Select';
import { useAvailabilitySocket } from '../../../hooks/useAvailabilitySocket';
import { useHighlightIds } from '../../../hooks/useHighlightIds';
import { getCoordinatorDashboard } from '../../../services/analyticsService';
import { getErrorMessage } from '../../../utils/errors';
import BookingDetailModal from '../../superadmin/components/BookingDetailModal';
import { getMyBookings } from '../bookingsService';
import IncentiveTable from '../components/IncentiveTable';
import PayBookingDialog from '../components/PayBookingDialog';
import styles from './BookingsPage.module.css';

const STATUS_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const DEFAULT_FILTERS = {
  status: 'ALL',
  branch_name: 'ALL',
  vehicle_id: '',
  start_date: '',
  end_date: '',
  page: 1,
  page_size: 10,
};

export default function BookingsPage() {
  const branchId = useId();
  const vehicleIdInput = useId();

  const [branches, setBranches] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [reloadTick, setReloadTick] = useState(0);

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({
    total_items: 0,
    total_pages: 1,
    current_page: 1,
    page_size: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewingId, setViewingId] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const { highlightedIds, flashId } = useHighlightIds(2000);

  useEffect(() => {
    let active = true;
    getCoordinatorDashboard()
      .then((dash) => {
        if (!active) return;
        const list = (dash.fleet_overview?.branches || [])
          .map((b) => b.branch_name)
          .filter(Boolean);
        if (list.length > 0) setBranches(list);
      })
      .catch(() => {
        // Non-blocking fallback
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      getMyBookings(filters)
        .then((res) => {
          if (!active) return;
          setBookings(res.items);
          setPagination(res.pagination);
          setError('');
          setLoading(false);
        })
        .catch((err) => {
          if (!active) return;
          setError(getErrorMessage(err));
          setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, reloadTick]);

  const handleLiveEvent = useCallback(
    (event) => {
      if (event?.booking_id) flashId(event.booking_id);
      setReloadTick((t) => t + 1);
    },
    [flashId]
  );

  useAvailabilitySocket(handleLiveEvent);

  const updateFilters = (patch) => {
    setLoading(true);
    setError('');
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  };

  const triggerReload = () => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  };

  const branchOptions = [
    { value: 'ALL', label: 'All branches' },
    ...branches.map((b) => ({ value: b, label: b })),
  ];

  return (
    <AppShell title="My Bookings">
      <div className={styles.page}>
        <section className={styles.filterCard} aria-label="Booking filters">
          <div className={styles.topGrid}>
            <div className={styles.field}>
              <label htmlFor={branchId} className={styles.fieldLabel}>
                Branch
              </label>
              <Select
                id={branchId}
                options={branchOptions}
                value={filters.branch_name}
                onChange={(e) => updateFilters({ branch_name: e.target.value })}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor={vehicleIdInput} className={styles.fieldLabel}>
                Vehicle ID
              </label>
              <Input
                id={vehicleIdInput}
                type="number"
                min="1"
                placeholder="Any"
                value={filters.vehicle_id}
                onChange={(e) => updateFilters({ vehicle_id: e.target.value })}
              />
            </div>

            <DateRangePicker
              startDate={filters.start_date}
              endDate={filters.end_date}
              onStartDateChange={(start_date) => updateFilters({ start_date })}
              onEndDateChange={(end_date) => updateFilters({ end_date })}
            />

            <div>
              <Button
                variant="secondary"
                onClick={() => updateFilters(DEFAULT_FILTERS)}
              >
                Reset
              </Button>
            </div>
          </div>

          <div className={styles.tabs} role="tablist" aria-label="Booking status filter">
            {STATUS_TABS.map((tab) => {
              const active = filters.status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`${styles.tab} ${active ? styles.tabActive : ''}`.trim()}
                  onClick={() => updateFilters({ status: tab.value })}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Could not load bookings"
            description={error}
            action={
              <Button variant="secondary" onClick={triggerReload}>
                Retry
              </Button>
            }
          />
        ) : (
          <IncentiveTable
            bookings={bookings}
            loading={loading}
            readOnly
            showTabs={false}
            showCoordinatorColumn={false}
            showBranchColumn
            title="My bookings"
            subtitle="Coordinator incentives reflect the 5% / 8% tier at booking creation."
            highlightedIds={highlightedIds}
            serverPagination={{
              page: pagination.current_page || filters.page,
              pageSize: pagination.page_size || filters.page_size,
              totalItems: pagination.total_items ?? bookings.length,
              totalPages: pagination.total_pages || 1,
              pageSizeOptions: [10, 20, 50],
              onPageChange: (page) => updateFilters({ page }),
              onPageSizeChange: (page_size) =>
                updateFilters({ page_size, page: 1 }),
            }}
            onPay={setPayTarget}
            onView={(b) => setViewingId(b.id)}
          />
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
