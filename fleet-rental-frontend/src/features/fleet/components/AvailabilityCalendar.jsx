import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../../../components/Button';
import { findOverlappingBooking } from '../../../utils/availability';
import {
  addDaysIso,
  formatCurrency,
  getTodayIso,
  parseLocalDate,
} from '../../../utils/format';
import styles from './AvailabilityCalendar.module.css';

const DAYS_COUNT = 7;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatDayHeader(iso) {
  const d = parseLocalDate(iso);
  if (!d) return { top: iso, sub: '' };
  return {
    top: `${WEEKDAYS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}`,
    sub: MONTHS[d.getMonth()],
  };
}

export default function AvailabilityCalendar({
  vehicles = [],
  bookings = [],
  initialStartDate = '',
  canBook = false,
  highlightedIds = {},
  onSelectSlot,
  onViewBooking,
}) {
  const todayIso = getTodayIso();
  const [windowStart, setWindowStart] = useState(
    () => initialStartDate || todayIso
  );

  const days = useMemo(
    () => Array.from({ length: DAYS_COUNT }, (_, i) => addDaysIso(windowStart, i)),
    [windowStart]
  );

  const rangeLabel = `${days[0]} to ${days[days.length - 1]}`;

  return (
    <section className={styles.container} aria-label="Interactive availability calendar">
      <div className={styles.headerBar}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>Availability calendar</h2>
          <p className={styles.subtitle}>
            7-day window ({rangeLabel})
            {canBook ? ' — click an available date to reserve a vehicle' : ''}
          </p>
        </div>

        <div className={styles.legend} aria-hidden="true">
          <span className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchFree}`} />
            <span>Available</span>
          </span>
          <span className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchBooked}`} />
            <span>Booked</span>
          </span>
          <span className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchMaint}`} />
            <span>Maint / Inactive</span>
          </span>
        </div>

        <div className={styles.navControls}>
          <Button
            variant="secondary"
            size="sm"
            icon={ChevronLeft}
            onClick={() => setWindowStart((d) => addDaysIso(d, -7))}
            aria-label="Previous 7 days"
          >
            Prev
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setWindowStart(todayIso)}
          >
            Today
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setWindowStart((d) => addDaysIso(d, 7))}
            aria-label="Next 7 days"
          >
            Next
            <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className={styles.scrollWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.stickyCol}>Vehicle</th>
              {days.map((iso) => {
                const { top, sub } = formatDayHeader(iso);
                const isToday = iso === todayIso;
                return (
                  <th
                    key={iso}
                    className={isToday ? styles.todayHeader : undefined}
                  >
                    <div>{top}</div>
                    <div>{sub}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {vehicles.map((vehicle) => {
              const baseStatus = String(vehicle.status || '').toUpperCase();
              const isHighlighted = Boolean(highlightedIds[vehicle.id]);

              return (
                <tr
                  key={vehicle.id}
                  className={isHighlighted ? styles.liveHighlight : undefined}
                >
                  <td className={`${styles.stickyCol} ${styles.vehicleCell}`}>
                    <div className={styles.vehicleModel}>{vehicle.model_name}</div>
                    <div className={styles.vehicleMeta}>
                      <span className={styles.mono}>
                        {vehicle.registration_number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{vehicle.branch_name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatCurrency(vehicle.daily_rate)}/d</span>
                    </div>
                  </td>

                  {days.map((iso) => {
                    if (baseStatus !== 'AVAILABLE') {
                      return (
                        <td key={iso}>
                          <div className={styles.slotMaint}>
                            {baseStatus === 'MAINTENANCE' ? 'Maint' : 'Inactive'}
                          </div>
                        </td>
                      );
                    }

                    const booking = findOverlappingBooking(
                      vehicle.id,
                      bookings,
                      iso,
                      iso
                    );

                    if (booking) {
                      return (
                        <td key={iso}>
                          <button
                            type="button"
                            className={styles.slotBooked}
                            onClick={() => onViewBooking?.(booking.id)}
                            title={`Booking #${booking.id} (${booking.customer_name})`}
                          >
                            <span className={styles.mono}>#{booking.id}</span>
                            <span>{booking.status}</span>
                          </button>
                        </td>
                      );
                    }

                    const isPast = iso < todayIso;
                    if (canBook && !isPast) {
                      return (
                        <td key={iso}>
                          <button
                            type="button"
                            className={styles.slotBtn}
                            onClick={() => onSelectSlot?.(vehicle, iso)}
                            aria-label={`Book ${vehicle.model_name} starting ${iso}`}
                          >
                            Available
                          </button>
                        </td>
                      );
                    }

                    return (
                      <td key={iso}>
                        <div className={styles.slotStatic}>Free</div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
