import { Eye, Pencil, Trash2 } from 'lucide-react';
import Button from '../../../components/Button';
import StatusBadge from '../../../components/StatusBadge';
import Tooltip from '../../../components/Tooltip';
import { formatCurrency } from '../../../utils/format';
import styles from './VehicleTable.module.css';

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

export default function VehicleTable({
  vehicles,
  disableWhenBooked = false,
  isManager = false,
  canBook = true,
  highlightedIds = {},
  onView,
  onBook,
  onEdit,
  onDelete,
}) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.stickyCol}>Model</th>
            <th>Registration</th>
            <th>Category</th>
            <th>Branch</th>
            <th className={styles.numeric}>Daily rate</th>
            <th>Status</th>
            <th className={styles.numeric}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map((vehicle) => {
            const baseStatus = String(vehicle.status || '').toUpperCase();
            const shownStatus = String(
              vehicle.display_status || baseStatus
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
            const highlighted = Boolean(highlightedIds[vehicle.id]);

            return (
              <tr
                key={vehicle.id}
                className={highlighted ? styles.liveHighlight : undefined}
              >
                <td className={styles.stickyCol}>{vehicle.model_name}</td>
                <td className={styles.mono}>{vehicle.registration_number}</td>
                <td>{vehicle.category}</td>
                <td>{vehicle.branch_name}</td>
                <td className={styles.numeric}>{formatCurrency(vehicle.daily_rate)}</td>
                <td>
                  <StatusBadge status={shownStatus} highlight={highlighted} />
                </td>
                <td>
                  <div className={styles.actionsCell}>
                    {onBook &&
                      (bookable ? (
                        <Button size="sm" onClick={() => onBook(vehicle)}>
                          Book Vehicle
                        </Button>
                      ) : (
                        <Tooltip content={disabledReason}>
                          <Button size="sm" disabled>
                            Book Vehicle
                          </Button>
                        </Tooltip>
                      ))}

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
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
