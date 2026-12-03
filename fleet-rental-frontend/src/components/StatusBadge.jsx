import styles from './StatusBadge.module.css';

const STATUS_MAP = {
  ACTIVE: { label: 'Active', tone: 'green' },
  AVAILABLE: { label: 'Available', tone: 'green' },
  CONFIRMED: { label: 'Confirmed', tone: 'green' },
  BOOKED: { label: 'Booked', tone: 'amber' },
  PENDING: { label: 'Pending', tone: 'amber' },
  MAINTENANCE: { label: 'Maintenance', tone: 'amber' },
  CANCELLED: { label: 'Cancelled', tone: 'red' },
  INACTIVE: { label: 'Inactive', tone: 'grey' },
  COMPLETED: { label: 'Completed', tone: 'grey' },
};

/**
 * Displays vehicle, booking, or account status with a leading colour dot and explicit text.
 */
export default function StatusBadge({ status, highlight = false, className = '' }) {
  const key = String(status || '').toUpperCase();
  const meta = STATUS_MAP[key] || { label: status || 'Unknown', tone: 'grey' };

  return (
    <span
      className={[
        styles.badge,
        styles[meta.tone],
        highlight ? styles.highlight : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
