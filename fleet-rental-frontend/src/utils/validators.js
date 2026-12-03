import { getErrorMessage } from './errors';
import { getTodayIso, parseLocalDate } from './format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE_RE = /^(?:\+91)?[6-9]\d{9}$/;
const REG_NUMBER_RE = /^[A-Z]{2}-\d{2}-[A-Z]{1,2}-\d{4}$/;

export function isRequired(value) {
  return typeof value === 'string' ? value.trim().length > 0 : value !== null && value !== undefined;
}

export function validateEmail(email) {
  if (!isRequired(email)) return 'Email is required.';
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(password, minLength = 6) {
  if (!isRequired(password)) return 'Password is required.';
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  return '';
}

export function validateIndianPhone(phone) {
  if (!isRequired(phone)) return 'Customer mobile number is required.';
  const cleaned = phone.replace(/[\s-]+/g, '');
  if (!INDIAN_MOBILE_RE.test(cleaned)) {
    return 'Enter a valid 10-digit Indian mobile number (e.g. +919876543210 or 9876543210).';
  }
  return '';
}

export function validateBookingDates(startDate, endDate) {
  const errors = { start_date: '', end_date: '' };
  const today = getTodayIso();

  if (!isRequired(startDate)) {
    errors.start_date = 'Start date is required.';
  } else {
    const start = parseLocalDate(startDate);
    const todayDate = parseLocalDate(today);
    if (!start) {
      errors.start_date = 'Enter a valid start date.';
    } else if (todayDate && start < todayDate) {
      errors.start_date = 'Start date cannot be in the past.';
    }
  }

  if (!isRequired(endDate)) {
    errors.end_date = 'End date is required.';
  } else {
    const end = parseLocalDate(endDate);
    if (!end) {
      errors.end_date = 'Enter a valid end date.';
    } else if (startDate && parseLocalDate(startDate) && end < parseLocalDate(startDate)) {
      errors.end_date = getErrorMessage('INVALID_DATE_RANGE');
    }
  }

  return errors;
}

export function validateRegistrationNumber(reg) {
  if (!isRequired(reg)) return 'Registration number is required.';
  const normalized = reg.trim().toUpperCase();
  if (!REG_NUMBER_RE.test(normalized)) {
    return 'Use standard format such as KL-07-AB-1234.';
  }
  return '';
}
