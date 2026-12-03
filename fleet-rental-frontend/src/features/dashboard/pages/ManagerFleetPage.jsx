import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, Car, LayoutGrid, Plus, Table2 } from 'lucide-react';
import AppShell from '../../../components/AppShell';
import Button from '../../../components/Button';
import CategoryPills from '../../../components/CategoryPills';
import ConfirmDialog from '../../../components/ConfirmDialog';
import DateRangePicker from '../../../components/DateRangePicker';
import EmptyState from '../../../components/EmptyState';
import Pagination from '../../../components/Pagination';
import SearchInput from '../../../components/SearchInput';
import Select from '../../../components/Select';
import { SkeletonCard } from '../../../components/Skeleton';
import { useAuth } from '../../../hooks/useAuth';
import { useAvailabilitySocket } from '../../../hooks/useAvailabilitySocket';
import { useHighlightIds } from '../../../hooks/useHighlightIds';
import { useToast } from '../../../hooks/useToast';
import { getEffectiveVehicleStatus } from '../../../utils/availability';
import { getErrorMessage } from '../../../utils/errors';
import { getTodayIso } from '../../../utils/format';
import { getBookings } from '../../bookings/bookingsService';
import AvailabilityCalendar from '../../fleet/components/AvailabilityCalendar';
import VehicleCard from '../../fleet/components/VehicleCard';
import VehicleFormDrawer from '../../fleet/components/VehicleFormDrawer';
import VehicleTable from '../../fleet/components/VehicleTable';
import { deleteVehicle, getVehicles } from '../../fleet/fleetService';
import BookingDetailModal from '../../superadmin/components/BookingDetailModal';
import VehicleDetailModal from '../../superadmin/components/VehicleDetailModal';
import styles from './ManagerFleetPage.module.css';

const CATEGORY_OPTIONS = ['All', 'Sedan', 'SUV', 'Commercial', 'Luxury'];

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'INACTIVE', label: 'Inactive' },
];

const DEFAULT_FILTERS = {
  search: '',
  status: 'ALL',
  category: 'All',
  available_from: '',
  available_to: '',
  page: 1,
  page_size: 10,
};

export default function ManagerFleetPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const statusId = useId();

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [reloadTick, setReloadTick] = useState(0);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid' | 'calendar'

  const [vehicles, setVehicles] = useState([]);
  const [activeBookings, setActiveBookings] = useState([]);
  const [pagination, setPagination] = useState({
    total_items: 0,
    total_pages: 1,
    current_page: 1,
    page_size: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { highlightedIds, flashId } = useHighlightIds(2000);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [viewingVehicleId, setViewingVehicleId] = useState(null);
  const [viewingBookingId, setViewingBookingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      Promise.all([
        getVehicles(filters),
        getBookings({ page: 1, page_size: 100 }).catch(() => ({ items: [] })),
      ])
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

  const handleLiveEvent = useCallback(
    (event) => {
      if (event?.vehicle_id) flashId(event.vehicle_id);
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
          filters.available_from,
          filters.available_to
        ),
      })),
    [vehicles, activeBookings, filters.available_from, filters.available_to]
  );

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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteVehicle(deleteTarget.id);
      showToast({
        type: 'success',
        title: 'Vehicle deleted',
        message: `${deleteTarget.model_name} (${deleteTarget.registration_number}) removed.`,
      });
      setDeleteTarget(null);
      triggerReload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to delete vehicle',
        message: getErrorMessage(err),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell title="Branch Fleet">
      <div className={styles.page}>
        <section className={styles.filterCard} aria-label="Branch fleet filters">
          <div className={styles.topGrid}>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Search model or registration</span>
              <SearchInput
                value={filters.search}
                onChange={(search) => updateFilters({ search })}
                placeholder="e.g. Innova or MH01AB1234"
                ariaLabel="Search vehicles"
              />
            </div>

            <div className={styles.field}>
              <label htmlFor={statusId} className={styles.fieldLabel}>
                Status
              </label>
              <Select
                id={statusId}
                options={STATUS_OPTIONS}
                value={filters.status}
                onChange={(e) => updateFilters({ status: e.target.value })}
              />
            </div>

            <div className={styles.datesWrap}>
              <DateRangePicker
                startDate={filters.available_from}
                endDate={filters.available_to}
                onStartDateChange={(available_from) =>
                  updateFilters({ available_from })
                }
                onEndDateChange={(available_to) => updateFilters({ available_to })}
                minDate={getTodayIso()}
              />
            </div>
          </div>

          <div className={styles.bottomRow}>
            <CategoryPills
              options={CATEGORY_OPTIONS}
              value={filters.category}
              onChange={(category) => updateFilters({ category })}
            />

            <Button
              variant="ghost"
              size="sm"
              onClick={() => updateFilters(DEFAULT_FILTERS)}
            >
              Clear filters
            </Button>
          </div>
        </section>

        <div className={styles.toolbar}>
          <div className={styles.count}>
            {user?.branch_name ? `${user.branch_name} Branch · ` : ''}
            {loading
              ? 'Loading vehicles…'
              : `${pagination.total_items ?? vehicles.length} ${
                  (pagination.total_items ?? vehicles.length) === 1
                    ? 'vehicle'
                    : 'vehicles'
                }`}
          </div>

          <div className={styles.controls}>
            <div className={styles.viewToggle} role="group" aria-label="View mode">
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
                className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`.trim()}
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Cards</span>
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

            <Button
              size="sm"
              icon={Plus}
              onClick={() => {
                setEditingVehicle(null);
                setDrawerOpen(true);
              }}
            >
              Add Vehicle
            </Button>
          </div>
        </div>

        {loading ? (
          <div className={styles.grid}>
            {Array.from({ length: 4 }).map((_, idx) => (
              <SkeletonCard key={idx} />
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
            description="Adjust the category, status, search query, or availability dates."
            action={
              <Button
                variant="secondary"
                onClick={() => updateFilters(DEFAULT_FILTERS)}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className={styles.tableWrap}>
            {viewMode === 'table' && (
              <VehicleTable
                vehicles={enrichedVehicles}
                isManager
                canBook={false}
                highlightedIds={highlightedIds}
                onView={(v) => setViewingVehicleId(v.id)}
                onEdit={(v) => {
                  setEditingVehicle(v);
                  setDrawerOpen(true);
                }}
                onDelete={setDeleteTarget}
              />
            )}

            {viewMode === 'grid' && (
              <div style={{ padding: 16 }}>
                <div className={styles.grid}>
                  {enrichedVehicles.map((vehicle) => (
                    <VehicleCard
                      key={vehicle.id}
                      vehicle={vehicle}
                      displayStatus={vehicle.display_status}
                      isManager
                      canBook={false}
                      highlighted={Boolean(highlightedIds[vehicle.id])}
                      onView={(v) => setViewingVehicleId(v.id)}
                      onEdit={(v) => {
                        setEditingVehicle(v);
                        setDrawerOpen(true);
                      }}
                      onDelete={setDeleteTarget}
                    />
                  ))}
                </div>
              </div>
            )}

            {viewMode === 'calendar' && (
              <AvailabilityCalendar
                vehicles={enrichedVehicles}
                bookings={activeBookings}
                initialStartDate={filters.available_from}
                canBook={false}
                highlightedIds={highlightedIds}
                onViewBooking={(bookingId) => setViewingBookingId(bookingId)}
              />
            )}

            <Pagination
              page={pagination.current_page || filters.page}
              pageSize={pagination.page_size || filters.page_size}
              totalItems={pagination.total_items ?? vehicles.length}
              totalPages={pagination.total_pages || 1}
              pageSizeOptions={[10, 20, 50]}
              onPageChange={(page) => updateFilters({ page })}
              onPageSizeChange={(page_size) => updateFilters({ page_size, page: 1 })}
            />
          </div>
        )}
      </div>

      <VehicleFormDrawer
        open={drawerOpen}
        vehicle={editingVehicle}
        defaultBranch={user?.branch_name || ''}
        lockBranch
        onClose={() => setDrawerOpen(false)}
        onSaved={triggerReload}
      />

      <VehicleDetailModal
        key={viewingVehicleId || 'closed'}
        open={Boolean(viewingVehicleId)}
        vehicleId={viewingVehicleId}
        onClose={() => setViewingVehicleId(null)}
        onEdit={(v) => {
          setEditingVehicle(v);
          setDrawerOpen(true);
        }}
      />

      <BookingDetailModal
        key={viewingBookingId || 'closed-bk'}
        open={Boolean(viewingBookingId)}
        bookingId={viewingBookingId}
        onClose={() => setViewingBookingId(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete vehicle?"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.model_name} (${deleteTarget.registration_number})? Vehicles linked to bookings cannot be removed.`
            : ''
        }
        confirmLabel="Delete vehicle"
        confirmVariant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
