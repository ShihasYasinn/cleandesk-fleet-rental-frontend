import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, CalendarDays, Car, LayoutGrid, Table2 } from 'lucide-react';
import AppShell from '../../../components/AppShell';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import FilterBar from '../../../components/FilterBar';
import Pagination from '../../../components/Pagination';
import Select from '../../../components/Select';
import { SkeletonCard } from '../../../components/Skeleton';
import { useAvailabilitySocket } from '../../../hooks/useAvailabilitySocket';
import { useHighlightIds } from '../../../hooks/useHighlightIds';
import { getCoordinatorDashboard } from '../../../services/analyticsService';
import { getEffectiveVehicleStatus } from '../../../utils/availability';
import { getErrorMessage } from '../../../utils/errors';
import { addDaysIso, getTodayIso } from '../../../utils/format';
import { getBookings } from '../../bookings/bookingsService';
import BookingDrawer from '../../bookings/components/BookingDrawer';
import BookingDetailModal from '../../superadmin/components/BookingDetailModal';
import VehicleDetailModal from '../../superadmin/components/VehicleDetailModal';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import VehicleCard from '../components/VehicleCard';
import VehicleTable from '../components/VehicleTable';
import { getVehicles, getVehiclesByBranch } from '../fleetService';
import styles from './FleetPage.module.css';

const FALLBACK_BRANCHES = ['Mumbai', 'Bengaluru', 'Kochi', 'Chennai', 'Delhi'];
const CATEGORY_OPTIONS = ['All', 'Sedan', 'SUV', 'Commercial', 'Luxury'];
const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export default function FleetPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialBranch = searchParams.get('branch_name') || 'ALL';

  const [branches, setBranches] = useState(FALLBACK_BRANCHES);
  const [filters, setFilters] = useState(() => ({
    branch_name: initialBranch,
    category: 'All',
    status: 'ALL',
    search: '',
    start_date: '',
    end_date: '',
    page: 1,
    page_size: 12,
  }));
  const [reloadTick, setReloadTick] = useState(0);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table' | 'calendar'
  const [vehicles, setVehicles] = useState([]);
  const [activeBookings, setActiveBookings] = useState([]);
  const [pagination, setPagination] = useState({
    total_items: 0,
    total_pages: 1,
    current_page: 1,
    page_size: 12,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { highlightedIds, flashId } = useHighlightIds(2000);

  const [viewingVehicleId, setViewingVehicleId] = useState(null);
  const [viewingBookingId, setViewingBookingId] = useState(null);
  const [bookingState, setBookingState] = useState({
    vehicle: null,
    startDate: '',
    endDate: '',
  });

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
        // Keep fallback branches
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (
        filters.start_date &&
        filters.end_date &&
        filters.end_date < filters.start_date
      ) {
        setError(getErrorMessage('INVALID_DATE_RANGE'));
        setLoading(false);
        return;
      }

      const branch =
        filters.branch_name && filters.branch_name !== 'ALL'
          ? filters.branch_name
          : '';
      const vehicleReq = branch
        ? getVehiclesByBranch(branch, filters)
        : getVehicles(filters);

      const bookingReq = getBookings({
        branch_name: branch || undefined,
        page: 1,
        page_size: 100,
      }).catch(() => ({ items: [] }));

      Promise.all([vehicleReq, bookingReq])
        .then(([vehRes, bkRes]) => {
          if (!active) return;
          setVehicles(vehRes.items);
          setPagination(vehRes.pagination);
          setActiveBookings(bkRes.items || []);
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

  const triggerReload = () => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  };

  const handleLiveEvent = useCallback(
    (event) => {
      if (event?.vehicle_id) {
        flashId(event.vehicle_id);
      }
      setReloadTick((t) => t + 1);
    },
    [flashId]
  );

  useAvailabilitySocket(handleLiveEvent);

  const enrichedVehicles = useMemo(
    () =>
      vehicles.map((v) => ({
        ...v,
        display_status: getEffectiveVehicleStatus(
          v,
          activeBookings,
          filters.start_date,
          filters.end_date
        ),
      })),
    [vehicles, activeBookings, filters.start_date, filters.end_date]
  );

  const hasDateRangeFilter = Boolean(filters.start_date && filters.end_date);

  const handleFilterChange = (patch) => {
    setLoading(true);
    setError('');
    if (patch.branch_name !== undefined) {
      if (patch.branch_name === 'ALL') {
        searchParams.delete('branch_name');
      } else {
        searchParams.set('branch_name', patch.branch_name);
      }
      setSearchParams(searchParams, { replace: true });
    }
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  };

  const handleClearFilters = () => {
    setLoading(true);
    setError('');
    searchParams.delete('branch_name');
    setSearchParams(searchParams, { replace: true });
    setFilters({
      branch_name: 'ALL',
      category: 'All',
      status: 'ALL',
      search: '',
      start_date: '',
      end_date: '',
      page: 1,
      page_size: 12,
    });
  };

  return (
    <AppShell title="Fleet Explorer">
      <div className={styles.page}>
        <FilterBar
          branches={branches}
          categories={CATEGORY_OPTIONS}
          filters={filters}
          onChange={handleFilterChange}
          onClear={handleClearFilters}
          minDate={getTodayIso()}
        />

        <div className={styles.toolbar}>
          <div className={styles.count}>
            {loading
              ? 'Loading vehicles…'
              : `${pagination.total_items ?? vehicles.length} ${
                  (pagination.total_items ?? vehicles.length) === 1
                    ? 'vehicle'
                    : 'vehicles'
                }`}
          </div>

          <div className={styles.controls}>
            <div style={{ width: 150 }}>
              <Select
                aria-label="Filter by vehicle status"
                options={STATUS_OPTIONS}
                value={filters.status}
                onChange={(e) => handleFilterChange({ status: e.target.value })}
              />
            </div>

            <div className={styles.viewToggle} role="group" aria-label="View mode">
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`.trim()}
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'table' ? styles.viewBtnActive : ''}`.trim()}
                onClick={() => setViewMode('table')}
                aria-pressed={viewMode === 'table'}
              >
                <Table2 size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Table</span>
              </button>
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'calendar' ? styles.viewBtnActive : ''}`.trim()}
                onClick={() => setViewMode('calendar')}
                aria-pressed={viewMode === 'calendar'}
              >
                <CalendarDays size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Calendar</span>
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className={styles.grid}>
            {Array.from({ length: 8 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Could not load fleet"
            description={error}
            action={
              <Button variant="secondary" onClick={triggerReload}>
                Retry
              </Button>
            }
          />
        ) : enrichedVehicles.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No vehicles match these filters"
            description="Adjust the branch, category, status, search query, or date range to view available vehicles."
            action={
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            {viewMode === 'grid' && (
              <div className={styles.grid}>
                {enrichedVehicles.map((vehicle) => (
                  <VehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    displayStatus={vehicle.display_status}
                    disableWhenBooked={hasDateRangeFilter}
                    isManager={false}
                    canBook
                    highlighted={Boolean(highlightedIds[vehicle.id])}
                    onView={(v) => setViewingVehicleId(v.id)}
                    onBook={(v) =>
                      setBookingState({
                        vehicle: v,
                        startDate: filters.start_date,
                        endDate: filters.end_date,
                      })
                    }
                  />
                ))}
              </div>
            )}

            {viewMode === 'table' && (
              <VehicleTable
                vehicles={enrichedVehicles}
                disableWhenBooked={hasDateRangeFilter}
                isManager={false}
                canBook
                highlightedIds={highlightedIds}
                onView={(v) => setViewingVehicleId(v.id)}
                onBook={(v) =>
                  setBookingState({
                    vehicle: v,
                    startDate: filters.start_date,
                    endDate: filters.end_date,
                  })
                }
              />
            )}

            {viewMode === 'calendar' && (
              <AvailabilityCalendar
                vehicles={enrichedVehicles}
                bookings={activeBookings}
                initialStartDate={filters.start_date}
                canBook
                highlightedIds={highlightedIds}
                onSelectSlot={(v, isoDate) =>
                  setBookingState({
                    vehicle: v,
                    startDate: isoDate,
                    endDate: addDaysIso(isoDate, 2),
                  })
                }
                onViewBooking={(bookingId) => setViewingBookingId(bookingId)}
              />
            )}

            <Pagination
              page={pagination.current_page || filters.page}
              pageSize={pagination.page_size || filters.page_size}
              totalItems={pagination.total_items ?? vehicles.length}
              totalPages={pagination.total_pages || 1}
              pageSizeOptions={[12, 24, 48]}
              onPageChange={(page) => handleFilterChange({ page })}
              onPageSizeChange={(page_size) =>
                handleFilterChange({ page_size, page: 1 })
              }
            />
          </>
        )}
      </div>

      <VehicleDetailModal
        key={viewingVehicleId || 'closed'}
        open={Boolean(viewingVehicleId)}
        vehicleId={viewingVehicleId}
        onClose={() => setViewingVehicleId(null)}
      />

      <BookingDetailModal
        key={viewingBookingId || 'closed-bk'}
        open={Boolean(viewingBookingId)}
        bookingId={viewingBookingId}
        onClose={() => setViewingBookingId(null)}
      />

      <BookingDrawer
        open={Boolean(bookingState.vehicle)}
        vehicle={bookingState.vehicle}
        initialStartDate={bookingState.startDate}
        initialEndDate={bookingState.endDate}
        onClose={() => setBookingState({ vehicle: null, startDate: '', endDate: '' })}
        onBooked={triggerReload}
      />
    </AppShell>
  );
}
