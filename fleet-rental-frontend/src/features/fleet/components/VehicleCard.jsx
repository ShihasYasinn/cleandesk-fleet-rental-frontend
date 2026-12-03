import { Eye, Pencil, Trash2 } from 'lucide-react';
import Button from '../../../components/Button';
import StatusBadge from '../../../components/StatusBadge';
import Tooltip from '../../../components/Tooltip';
import { formatCurrency } from '../../../utils/format';
import styles from './VehicleCard.module.css';

function getDisabledReason(baseStatus, shownStatus, canBook, disableWhenBooked) {
  if (!canBook) {
    return 'Only Coordinator accounts can create bookings.';
  }
  if (baseStatus === 'MAINTENANCE') {
    return 'Vehicle is under maintenance.';
  }
  if (baseStatus === 'INACTIVE') {
    return 'Vehicle is inactive and unavailable for rentals.';
  }
  if (shownStatus === 'BOOKED' && disableWhenBooked) {
    return 'Vehicle is booked for the selected dates.';
  }
  return '';
}

export default function VehicleCard({
  vehicle,
  displayStatus = '',
  disableWhenBooked = false,
  isManager = false,
  canBook = true,
  highlighted = false,
  onView,
  onBook,
  onEdit,
  onDelete,
}) {
  const baseStatus = String(vehicle.status || '').toUpperCase();
  const shownStatus = String(
    displayStatus || vehicle.display_status || baseStatus
  ).toUpperCase();

  const bookable =
    canBook &&
    baseStatus === 'AVAILABLE' &&
    !(shownStatus === 'BOOKED' && disableWhenBooked);
  const disabledReason = getDisabledReason(
    baseStatus,
    shownStatus,
    canBook,
    disableWhenBooked
  );

  return (
    <article
      className={`${styles.card} ${highlighted ? styles.liveHighlight : ''}`.trim()}
    >
      <div className={styles.header}>
        <div>
          <h3 className={styles.model}>{vehicle.model_name}</h3>
          <div className={styles.reg}>{vehicle.registration_number}</div>
        </div>
        <StatusBadge status={shownStatus} highlight={highlighted} />
      </div>

      <div className={styles.metaRow}>
        <span className={styles.tag}>{vehicle.category}</span>
        <span className={styles.tag}>{vehicle.branch_name}</span>
      </div>

      <div className={styles.rateRow}>
        <span className={styles.rateLabel}>Daily rate</span>
        <div className={styles.rateValue}>
          {formatCurrency(vehicle.daily_rate)}
          <span className={styles.rateUnit}> / day</span>
        </div>
      </div>

      <div className={styles.actions}>
        {onBook && (
          <div className={styles.bookBtnWrap}>
            {bookable ? (
              <Button fullWidth size="sm" onClick={() => onBook(vehicle)}>
                Book Vehicle
              </Button>
            ) : (
              <Tooltip content={disabledReason} fullWidth>
                <Button fullWidth size="sm" disabled>
                  Book Vehicle
                </Button>
              </Tooltip>
            )}
          </div>
        )}

        {onView && (
          <Button
            variant="ghost"
            size="sm"
            icon={Eye}
            onClick={() => onView(vehicle)}
            aria-label={`View ${vehicle.model_name}`}
          >
            View
          </Button>
        )}

        {isManager && onEdit && (
          <Button
            variant="secondary"
            size="sm"
            icon={Pencil}
            onClick={() => onEdit(vehicle)}
            aria-label={`Edit ${vehicle.model_name}`}
          >
            Edit
          </Button>
        )}

        {isManager && onDelete && (
          <Button
            variant="dangerOutline"
            size="sm"
            icon={Trash2}
            onClick={() => onDelete(vehicle)}
            aria-label={`Delete ${vehicle.model_name}`}
          >
            Delete
          </Button>
        )}
      </div>
    </article>
  );
}
