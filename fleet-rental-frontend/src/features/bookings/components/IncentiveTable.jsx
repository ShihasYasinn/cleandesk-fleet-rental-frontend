import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarX } from 'lucide-react';
import Button from '../../../components/Button';
import ConfirmDialog from '../../../components/ConfirmDialog';
import EmptyState from '../../../components/EmptyState';
import Pagination from '../../../components/Pagination';
import PaymentBadge from '../../../components/PaymentBadge';
import { Skeleton } from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { formatCurrency, formatDateRange } from '../../../utils/format';
import styles from './IncentiveTable.module.css';

const STATUS_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const DEFAULT_PAGE_SIZE = 6;

export default function IncentiveTable({
  bookings = [],
  loading = false,
  readOnly = false,
  title = 'Bookings & coordinator incentives',
  subtitle = '',
  headerAction = null,
  showTabs = true,
  showPagination = true,
  showCoordinatorColumn = true,
  showBranchColumn = false,
  serverPagination = null,
  highlightedIds = {},
  emptyTitle = 'No bookings found',
  emptyDescription = 'No reservations match the selected status or branch filter.',
  onStatusChange,
  onPay,
  onView,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [amountSort, setAmountSort] = useState('none'); // 'none' | 'desc' | 'asc'
  const [clientPage, setClientPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const isServerPaged = Boolean(serverPagination);

  const filteredAndSorted = useMemo(() => {
    const filtered =
      isServerPaged || !showTabs || statusFilter === 'ALL'
        ? bookings
        : bookings.filter((b) => b.status === statusFilter);

    if (amountSort === 'none') return filtered;
    return [...filtered].sort((a, b) =>
      amountSort === 'asc'
        ? Number(a.total_amount || 0) - Number(b.total_amount || 0)
        : Number(b.total_amount || 0) - Number(a.total_amount || 0)
    );
  }, [bookings, statusFilter, amountSort, isServerPaged, showTabs]);

  const totalPages = isServerPaged
    ? Math.max(1, serverPagination.totalPages || 1)
    : Math.max(1, Math.ceil(filteredAndSorted.length / DEFAULT_PAGE_SIZE));
  const safePage = isServerPaged
    ? serverPagination.page || 1
    : Math.min(clientPage, totalPages);

  const visibleBookings = isServerPaged || !showPagination
    ? filteredAndSorted
    : filteredAndSorted.slice(
        (safePage - 1) * DEFAULT_PAGE_SIZE,
        safePage * DEFAULT_PAGE_SIZE
      );

  const hasActionsCol = Boolean(!readOnly || onView || onPay);
  const colCount =
    7 +
    (showBranchColumn ? 1 : 0) +
    (showCoordinatorColumn ? 1 : 0) +
    (hasActionsCol ? 1 : 0);

  const cycleSort = () => {
    if (!isServerPaged) setClientPage(1);
    setAmountSort((prev) =>
      prev === 'none' ? 'desc' : prev === 'desc' ? 'asc' : 'none'
    );
  };

  const handleTransition = async (booking, nextStatus) => {
    if (!onStatusChange) return;
    setBusyId(booking.id);
    try {
      await onStatusChange(booking, nextStatus);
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

  const SortIcon =
    amountSort === 'asc'
      ? ArrowUp
      : amountSort === 'desc'
        ? ArrowDown
        : ArrowUpDown;

  return (
    <section className={styles.container} aria-label={title}>
      <div className={styles.headerBar}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>{title}</h2>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>

        {showTabs && !isServerPaged ? (
          <div className={styles.tabs} role="tablist" aria-label="Booking status filter">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`${styles.tab} ${active ? styles.tabActive : ''}`.trim()}
                  onClick={() => {
                    setStatusFilter(tab.value);
                    setClientPage(1);
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          headerAction
        )}
      </div>

      {loading ? (
        <div className={styles.scrollWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.stickyCol}>Booking ID</th>
                <th>Vehicle</th>
                {showBranchColumn && <th>Branch</th>}
                <th>Customer</th>
                {showCoordinatorColumn && <th>Coordinator</th>}
                <th>Dates</th>
                <th className={styles.numeric}>Amount</th>
                <th className={styles.numeric}>Incentive</th>
                <th>Payment</th>
                <th>Status</th>
                {hasActionsCol && <th className={styles.numeric}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx}>
                  <td colSpan={colCount} className={styles.skeletonCell}>
                    <Skeleton height={22} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : visibleBookings.length === 0 ? (
        <EmptyState
          icon={CalendarX}
          title={emptyTitle}
          description={emptyDescription}
          action={
            showTabs && !isServerPaged && statusFilter !== 'ALL' ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatusFilter('ALL');
                  setClientPage(1);
                }}
              >
                Show all bookings
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className={styles.scrollWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.stickyCol}>Booking ID</th>
                  <th>Vehicle</th>
                  {showBranchColumn && <th>Branch</th>}
                  <th>Customer</th>
                  {showCoordinatorColumn && <th>Coordinator</th>}
                  <th>Dates</th>
                  <th className={styles.numeric}>
                    <button
                      type="button"
                      className={styles.sortBtn}
                      onClick={cycleSort}
                      aria-label="Sort by booking amount"
                    >
                      <span>Amount</span>
                      <SortIcon size={13} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </th>
                  <th className={styles.numeric}>Incentive</th>
                  <th>Payment</th>
                  <th>Status</th>
                  {hasActionsCol && <th className={styles.numeric}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visibleBookings.map((booking) => {
                  const isBusy = busyId === booking.id;
                  const canConfirm = !readOnly && booking.status === 'PENDING';
                  const canComplete = !readOnly && booking.status === 'CONFIRMED';
                  const canCancel =
                    !readOnly &&
                    (booking.status === 'PENDING' || booking.status === 'CONFIRMED');
                  const canPay =
                    Boolean(onPay) &&
                    !booking.payment_ref &&
                    (booking.status === 'PENDING' || booking.status === 'CONFIRMED');
                  const isHighlighted = Boolean(highlightedIds[booking.id]);

                  return (
                    <tr
                      key={booking.id}
                      className={isHighlighted ? styles.liveHighlight : undefined}
                    >
                      <td className={`${styles.stickyCol} ${styles.mono}`}>
                        #{booking.id}
                      </td>
                      <td>
                        <div>{booking.model_name}</div>
                        <div className={styles.vehicleSub}>
                          {booking.registration_number}
                        </div>
                      </td>
                      {showBranchColumn && <td>{booking.branch_name}</td>}
                      <td>
                        <div>{booking.customer_name}</div>
                        {booking.customer_phone && (
                          <div className={styles.vehicleSub}>
                            {booking.customer_phone}
                          </div>
                        )}
                      </td>
                      {showCoordinatorColumn && <td>{booking.coordinator_name}</td>}
                      <td>{formatDateRange(booking.start_date, booking.end_date)}</td>
                      <td className={styles.numeric}>
                        {formatCurrency(booking.total_amount)}
                      </td>
                      <td className={styles.numeric}>
                        {formatCurrency(booking.coordinator_incentive)}
                      </td>
                      <td>
                        <PaymentBadge paymentRef={booking.payment_ref} />
                      </td>
                      <td>
                        <StatusBadge status={booking.status} />
                      </td>
                      {hasActionsCol && (
                        <td className={styles.numeric}>
                          {onView || canPay || canConfirm || canComplete || canCancel ? (
                            <div className={styles.actionsCell}>
                              {onView && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => onView(booking)}
                                >
                                  View
                                </Button>
                              )}
                              {canPay && (
                                <Button
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => onPay(booking)}
                                >
                                  Pay &amp; Confirm
                                </Button>
                              )}
                              {canConfirm && (
                                <Button
                                  variant={canPay ? 'secondary' : 'primary'}
                                  size="sm"
                                  disabled={isBusy}
                                  loading={isBusy}
                                  onClick={() => handleTransition(booking, 'CONFIRMED')}
                                >
                                  Confirm
                                </Button>
                              )}
                              {canComplete && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  disabled={isBusy}
                                  loading={isBusy}
                                  onClick={() => handleTransition(booking, 'COMPLETED')}
                                >
                                  Complete
                                </Button>
                              )}
                              {canCancel && (
                                <Button
                                  variant="dangerOutline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => setCancelTarget(booking)}
                                >
                                  Cancel
                                </Button>
                              )}
                            </div>
                          ) : (
                            <span className={styles.noActions}>—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {showPagination && (
            <Pagination
              page={safePage}
              pageSize={
                isServerPaged ? serverPagination.pageSize : DEFAULT_PAGE_SIZE
              }
              totalItems={
                isServerPaged
                  ? serverPagination.totalItems
                  : filteredAndSorted.length
              }
              totalPages={totalPages}
              pageSizeOptions={
                isServerPaged ? serverPagination.pageSizeOptions : null
              }
              onPageChange={
                isServerPaged ? serverPagination.onPageChange : setClientPage
              }
              onPageSizeChange={
                isServerPaged ? serverPagination.onPageSizeChange : undefined
              }
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel booking?"
        description={
          cancelTarget
            ? `Cancel booking #${cancelTarget.id} for ${cancelTarget.customer_name} (${cancelTarget.registration_number})? The vehicle will return to Available.`
            : ''
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        confirmVariant="danger"
        loading={Boolean(cancelTarget && busyId === cancelTarget.id)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </section>
  );
}
