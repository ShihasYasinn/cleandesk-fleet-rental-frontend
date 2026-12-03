import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, Car, LayoutGrid, Plus, Table2 } from 'lucide-react';
import Button from '../../../components/Button';
import CategoryPills from '../../../components/CategoryPills';
import ConfirmDialog from '../../../components/ConfirmDialog';
import DateRangePicker from '../../../components/DateRangePicker';
import EmptyState from '../../../components/EmptyState';
import Input from '../../../components/Input';
import Pagination from '../../../components/Pagination';
import SearchInput from '../../../components/SearchInput';
import Select from '../../../components/Select';
import { SkeletonCard } from '../../../components/Skeleton';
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
import {
  deleteVehicle,
  getVehicles,
  getVehiclesByBranch,
} from '../../fleet/fleetService';
import BookingDetailModal from './BookingDetailModal';
import styles from './FleetOversightTab.module.css';
import VehicleDetailModal from './VehicleDetailModal';

const CATEGORY_OPTIONS = ['All', 'Sedan', 'SUV', 'Commercial', 'Luxury'];

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export default function FleetOversightTab({
  knownBranches = [],
  refreshSignal = 0,
  onFleetChanged,
}) {
  const { showToast } = useToast();
  const branchId = useId();
  const statusId = useId();

  const [filters, setFilters] = useState({
    search: '',
    branch_name: '',
    status: 'ALL',
    category: 'All',
    available_from: '',
    available_to: '',
    page: 1,
    page_size: 10,
  });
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

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [viewingVehicleId, setViewingVehicleId] = useState(null);
  const [viewingBookingId, setViewingBookingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const { highlightedIds, flashId } = useHighlightIds(2000);

  const handleFlashEvent = useCallback(
    (event) => {
      if (event?.vehicle_id) flashId(event.vehicle_id);
    },
    [flashId]
  );

  useAvailabilitySocket(handleFlashEvent);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const branch = filters.branch_name.trim();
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
  }, [filters, reloadTick, refreshSignal]);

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
      onFleetChanged?.();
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
    <div className={styles.section}>
      <div className={styles.filterCard}>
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
            <label htmlFor={branchId} className={styles.fieldLabel}>
              Branch
            </label>
            <Input
              id={branchId}
              list="fleet-oversight-branches"
              placeholder="All branches"
              value={filters.branch_name}
              onChange={(e) => updateFilters({ branch_name: e.target.value })}
            />
          </div>

          <datalist id="fleet-oversight-branches">
            {knownBranches.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>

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

          <DateRangePicker
            startDate={filters.available_from}
            endDate={filters.available_to}
            onStartDateChange={(available_from) => updateFilters({ available_from })}
            onEndDateChange={(available_to) => updateFilters({ available_to })}
            minDate={getTodayIso()}
          />
        </div>

        <div className={styles.bottomRow}>
          <CategoryPills
            options={CATEGORY_OPTIONS}
            value={filters.category}
            onChange={(category) => updateFilters({ category })}
          />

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
              variant="secondary"
              size="sm"
              onClick={() =>
                updateFilters({
                  search: '',
                  branch_name: '',
                  status: 'ALL',
                  category: 'All',
                  available_from: '',
                  available_to: '',
                  page: 1,
                })
              }
            >
              Reset
            </Button>

            <Button
              size="sm"
              icon={Plus}
              onClick={() => {
                setEditingVehicle(null);
                setDrawerOpen(true);
              }}
            >
              Add vehicle
            </Button>
          </div>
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
          description="Adjust the branch, category, status, or availability dates."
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

      <VehicleFormDrawer
        open={drawerOpen}
        vehicle={editingVehicle}
        defaultBranch={filters.branch_name.trim() || knownBranches[0] || 'Mumbai'}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => {
          triggerReload();
          onFleetChanged?.();
        }}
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
    </div>
  );
}
