import { getTodayIso } from './format.js';

/**
 * Checks if two inclusive YYYY-MM-DD date ranges overlap.
 * @param {string} startA
 * @param {string} endA
 * @param {string} startB
 * @param {string} endB
 * @returns {boolean}
 */
export function rangesOverlap(startA, endA, startB, endB) {
  if (!startA || !endA || !startB || !endB) return false;
  return startA <= endB && endA >= startB;
}

/**
 * Finds the first active (PENDING or CONFIRMED) booking overlapping a date window.
 * @param {number|string} vehicleId
 * @param {object[]} bookings
 * @param {string} startDate
 * @param {string} endDate
 * @returns {object|null}
 */
export function findOverlappingBooking(vehicleId, bookings = [], startDate, endDate) {
  if (!vehicleId || !Array.isArray(bookings) || bookings.length === 0) {
    return null;
  }
  return (
    bookings.find(
      (b) =>
        String(b.vehicle_id) === String(vehicleId) &&
        (b.status === 'PENDING' || b.status === 'CONFIRMED') &&
        rangesOverlap(b.start_date, b.end_date, startDate, endDate)
    ) || null
  );
}

/**
 * Derives display status (AVAILABLE | BOOKED | MAINTENANCE | INACTIVE) for a vehicle
 * using active bookings in the selected date window (or today if no range is picked).
 *
 * @param {object} vehicle
 * @param {object[]} bookings
 * @param {string} [filterStartDate]
 * @param {string} [filterEndDate]
 * @returns {string}
 */
export function getEffectiveVehicleStatus(
  vehicle,
  bookings = [],
  filterStartDate = '',
  filterEndDate = ''
) {
  const baseStatus = String(vehicle?.status || 'AVAILABLE').toUpperCase();
  if (baseStatus !== 'AVAILABLE') return baseStatus;

  const today = getTodayIso();
  const hasRange = Boolean(filterStartDate && filterEndDate);
  const start = hasRange ? filterStartDate : today;
  const end = hasRange ? filterEndDate : today;

  const conflict = findOverlappingBooking(vehicle.id, bookings, start, end);
  return conflict ? 'BOOKED' : 'AVAILABLE';
}
