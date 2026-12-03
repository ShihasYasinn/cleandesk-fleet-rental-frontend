import { useEffect, useState } from 'react';
import Button from '../../../components/Button';
import Modal from '../../../components/Modal';
import PaymentBadge from '../../../components/PaymentBadge';
import { Skeleton } from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { getErrorMessage } from '../../../utils/errors';
import { formatCurrency, formatDateRange, formatDateTime } from '../../../utils/format';
import { getBookingById } from '../../bookings/bookingsService';
import styles from './BookingDetailModal.module.css';

export default function BookingDetailModal({ open, bookingId, onClose }) {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !bookingId) return undefined;
    let active = true;

    getBookingById(bookingId)
      .then((data) => {
        if (!active) return;
        setBooking(data);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, bookingId]);

  if (!open) return null;

  return (
    <Modal
      open={open}
      title={booking ? `Booking #${booking.id}` : 'Booking details'}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {loading ? (
        <div className={styles.list}>
          <Skeleton height={20} />
          <Skeleton height={20} />
          <Skeleton height={20} />
          <Skeleton height={20} />
        </div>
      ) : error ? (
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
      ) : booking ? (
        <dl className={styles.list}>
          <div className={styles.row}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <StatusBadge status={booking.status} />
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Vehicle</dt>
            <dd className={styles.value}>
              {booking.model_name} ({booking.registration_number})
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Branch</dt>
            <dd className={styles.value}>{booking.branch_name}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Customer</dt>
            <dd className={styles.value}>
              {booking.customer_name} · {booking.customer_phone}
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Coordinator</dt>
            <dd className={styles.value}>
              {booking.coordinator_name}
              {booking.coordinator_email ? ` (${booking.coordinator_email})` : ''}
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Dates</dt>
            <dd className={styles.value}>
              {formatDateRange(booking.start_date, booking.end_date)} (
              {booking.rental_days || '—'} days)
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Total amount</dt>
            <dd className={styles.value}>{formatCurrency(booking.total_amount)}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Coordinator incentive</dt>
            <dd className={styles.value}>
              {formatCurrency(booking.coordinator_incentive)}
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Payment</dt>
            <dd className={styles.value}>
              <PaymentBadge paymentRef={booking.payment_ref} />
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Created</dt>
            <dd className={styles.value}>{formatDateTime(booking.created_at)}</dd>
          </div>
        </dl>
      ) : null}
    </Modal>
  );
}
