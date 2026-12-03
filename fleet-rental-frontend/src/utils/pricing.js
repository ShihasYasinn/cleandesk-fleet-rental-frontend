import { parseLocalDate } from './format.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const INCENTIVE_THRESHOLD_INR = 10000;
export const INCENTIVE_RATE_STANDARD = 0.05;
export const INCENTIVE_RATE_HIGH = 0.08;

/**
 * Calculates rental duration in days, inclusive of both start and end dates.
 * Returns 0 if either date is missing or endDate is before startDate.
 * @param {string} startDate
 * @param {string} endDate
 * @returns {number}
 */
export function calculateDays(startDate, endDate) {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  if (!start || !end) return 0;

  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

  if (endUtc < startUtc) return 0;
  return Math.round((endUtc - startUtc) / MS_PER_DAY) + 1;
}

/**
 * Calculates total rental amount from days and daily rate.
 * @param {number} days
 * @param {number} dailyRate
 * @returns {number}
 */
export function calculateTotal(days, dailyRate) {
  const d = Number(days);
  const r = Number(dailyRate);
  if (!Number.isFinite(d) || !Number.isFinite(r) || d <= 0 || r <= 0) {
    return 0;
  }
  return Math.round(d * r);
}

/**
 * Computes coordinator incentive using the 5% / 8% tier rule:
 * - 5% if total < ₹10,000
 * - 8% if total >= ₹10,000
 * @param {number} totalAmount
 * @returns {{ rate: number, percentage: number, amount: number, tierLabel: string }}
 */
export function calculateIncentive(totalAmount) {
  const total = Number(totalAmount);
  if (!Number.isFinite(total) || total <= 0) {
    return {
      rate: INCENTIVE_RATE_STANDARD,
      percentage: 5,
      amount: 0,
      tierLabel: '5% standard tier (< ₹10,000)',
    };
  }

  const isHighTier = total >= INCENTIVE_THRESHOLD_INR;
  const rate = isHighTier ? INCENTIVE_RATE_HIGH : INCENTIVE_RATE_STANDARD;
  const percentage = isHighTier ? 8 : 5;
  const tierLabel = isHighTier
    ? '8% high-value tier (₹10,000 or more)'
    : '5% standard tier (under ₹10,000)';

  return {
    rate,
    percentage,
    amount: Math.round(total * rate),
    tierLabel,
  };
}
