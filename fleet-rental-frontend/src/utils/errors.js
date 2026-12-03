/**
 * Maps backend and domain error codes to clear, plain-English messages.
 */
export const ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Invalid email or password.',
  ACCOUNT_INACTIVE: 'This account is inactive. Contact a superadmin.',
  AUTHENTICATION_FAILED: 'Your session has expired. Please sign in again.',
  UNAUTHORIZED_ROLE:
    'Access restricted. You do not have permission for that section.',
  VALIDATION_ERROR: 'Please review the highlighted fields and try again.',
  NOT_FOUND: 'The requested record could not be found.',
  DATA_CONFLICT:
    'This record cannot be modified or deleted because it is linked to existing bookings.',
  DUPLICATE_REGISTRATION:
    'A vehicle with this registration number already exists in the fleet.',
  INVALID_DATE_RANGE: 'End date must be on or after the start date.',
  VEHICLE_UNAVAILABLE_FOR_DATES:
    'This vehicle is already reserved for part of the selected date range.',
  INVALID_STATUS_TRANSITION:
    'This booking cannot move to the requested status from its current state.',
  INVALID_OPERATION: 'This operation is not allowed in the current state.',
};

/**
 * Returns a user-facing error message for a known error code or Error instance.
 * @param {string|{ message?: string, error_code?: string, code?: string }|null|undefined} errorOrCode
 * @param {string} [fallback]
 * @returns {string}
 */
export function getErrorMessage(
  errorOrCode,
  fallback = 'Something went wrong. Please try again.'
) {
  if (!errorOrCode) return fallback;
  if (typeof errorOrCode === 'string') {
    return ERROR_MESSAGES[errorOrCode] || errorOrCode;
  }
  if (errorOrCode.message) {
    return errorOrCode.message;
  }
  const code = errorOrCode.error_code || errorOrCode.code;
  if (code && ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code];
  }
  return fallback;
}
