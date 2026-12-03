import { useCallback, useEffect, useId, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from '../../../components/Button';
import DateRangePicker from '../../../components/DateRangePicker';
import EmptyState from '../../../components/EmptyState';
import Input from '../../../components/Input';
import { useAvailabilitySocket } from '../../../hooks/useAvailabilitySocket';
import { useHighlightIds } from '../../../hooks/useHighlightIds';
import { useToast } from '../../../hooks/useToast';
import { getErrorMessage } from '../../../utils/errors';
import { getBookings, updateBookingStatus } from '../../bookings/bookingsService';
import IncentiveTable from '../../bookings/components/IncentiveTable';
import PayBookingDialog from '../../bookings/components/PayBookingDialog';
import BookingDetailModal from './BookingDetailModal';
import styles from './BookingsOversightTab.module.css';

const STATUS_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export default function BookingsOversightTab({
  knownBranches = [],
  refreshSignal = 0,
  onBookingsChanged,
}) {
  const { showToast } = useToast();
  const branchId = useId();
  const vehicleIdInput = useId();

  const [filters, setFilters] = useState({
    status: 'ALL',
    branch_name: '',
    vehicle_id: '',
    start_date: '',
    end_date: '',
    page: 1,
    page_size: 10,
  });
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

  const [payTarget, setPayTarget] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const { highlightedIds, flashId } = useHighlightIds(2000);

  const handleFlashEvent = useCallback(
    (event) => {
      if (event?.booking_id) flashId(event.booking_id);
    },
    [flashId]
  );

  useAvailabilitySocket(handleFlashEvent);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      getBookings(filters)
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
  }, [filters, reloadTick, refreshSignal]);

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

  const handleTransition = async (booking, nextStatus) => {
    try {
      await updateBookingStatus(booking.id, nextStatus);
      showToast({
        type: nextStatus === 'CANCELLED' ? 'info' : 'success',
        title: `Booking #${booking.id} updated`,
        message: `Status changed to ${nextStatus}.`,
      });
      triggerReload();
      onBookingsChanged?.();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Status update failed',
        message: getErrorMessage(err),
      });
    }
  };

  return (
    <div className={styles.section}>
      <div className={styles.filterCard}>
        <div className={styles.topGrid}>
          <div className={styles.field}>
            <label htmlFor={branchId} className={styles.fieldLabel}>
              Branch
            </label>
            <Input
              id={branchId}
              list="bookings-oversight-branches"
              placeholder="All branches"
              value={filters.branch_name}
              onChange={(e) => updateFilters({ branch_name: e.target.value })}
            />
          </div>

          <datalist id="bookings-oversight-branches">
            {knownBranches.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>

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
              onClick={() =>
                updateFilters({
                  status: 'ALL',
                  branch_name: '',
                  vehicle_id: '',
                  start_date: '',
                  end_date: '',
                  page: 1,
                })
              }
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
      </div>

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
          readOnly={false}
          showTabs={false}
          showBranchColumn
          title="Cross-branch bookings & incentives"
          subtitle="Manage booking status transitions and payments across all branches."
          highlightedIds={highlightedIds}
          serverPagination={{
            page: pagination.current_page || filters.page,
            pageSize: pagination.page_size || filters.page_size,
            totalItems: pagination.total_items ?? bookings.length,
            totalPages: pagination.total_pages || 1,
            pageSizeOptions: [10, 20, 50],
            onPageChange: (page) => updateFilters({ page }),
            onPageSizeChange: (page_size) => updateFilters({ page_size, page: 1 }),
          }}
          onStatusChange={handleTransition}
          onPay={setPayTarget}
          onView={(b) => setViewingId(b.id)}
        />
      )}

      <BookingDetailModal
        key={viewingId || 'closed'}
        open={Boolean(viewingId)}
        bookingId={viewingId}
        onClose={() => setViewingId(null)}
      />

      <PayBookingDialog
        booking={payTarget}
        onClose={() => setPayTarget(null)}
        onPaid={() => {
          triggerReload();
          onBookingsChanged?.();
        }}
      />
    </div>
  );
}
