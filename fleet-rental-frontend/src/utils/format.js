const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-IN');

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

/**
 * Formats an integer or numeric amount in Indian Rupees (e.g. ₹12,500).
 * @param {number|string} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return inrFormatter.format(Math.round(num));
}

/**
 * Formats a number using en-IN grouping (e.g. 1,24,000).
 * @param {number|string} value
 * @returns {string}
 */
export function formatNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return numberFormatter.format(num);
}

/**
 * Parses an ISO date string (YYYY-MM-DD) or ISO timestamp as a Date.
 * @param {string} dateStr
 * @returns {Date|null}
 */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a YYYY-MM-DD or ISO timestamp string as "12 Dec 2026".
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDate(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return '—';
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Formats an ISO timestamp as "12 Dec 2026, 14:50".
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDateTime(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return '—';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${formatDate(dateStr)}, ${hours}:${minutes}`;
}

/**
 * Formats a start/end date pair concisely (e.g. "12–15 Dec 2026").
 * @param {string} startStr
 * @param {string} endStr
 * @returns {string}
 */
export function formatDateRange(startStr, endStr) {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  if (!start && !end) return '—';
  if (!end || startStr === endStr) return formatDate(startStr);
  if (!start) return formatDate(endStr);

  const sDay = String(start.getDate()).padStart(2, '0');
  const eDay = String(end.getDate()).padStart(2, '0');
  const sMonth = MONTHS[start.getMonth()];
  const eMonth = MONTHS[end.getMonth()];
  const sYear = start.getFullYear();
  const eYear = end.getFullYear();

  if (sYear === eYear && sMonth === eMonth) {
    return `${sDay}–${eDay} ${sMonth} ${sYear}`;
  }
  if (sYear === eYear) {
    return `${sDay} ${sMonth} – ${eDay} ${eMonth} ${sYear}`;
  }
  return `${sDay} ${sMonth} ${sYear} – ${eDay} ${eMonth} ${eYear}`;
}

/**
 * Returns today's date as YYYY-MM-DD in local time.
 * @returns {string}
 */
export function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Adds days to a YYYY-MM-DD string and returns YYYY-MM-DD.
 * @param {string} dateStr
 * @param {number} offsetDays
 * @returns {string}
 */
export function addDaysIso(dateStr, offsetDays) {
  const date = parseLocalDate(dateStr) || new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
