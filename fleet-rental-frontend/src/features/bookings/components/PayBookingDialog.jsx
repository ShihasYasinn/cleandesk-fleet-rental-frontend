import { useState } from 'react';
import ConfirmDialog from '../../../components/ConfirmDialog';
import { useToast } from '../../../hooks/useToast';
import { getErrorMessage } from '../../../utils/errors';
import { formatCurrency } from '../../../utils/format';
import { payBooking } from '../bookingsService';

export default function PayBookingDialog({ booking, onClose, onPaid }) {
  const { showToast } = useToast();
  const [paying, setPaying] = useState(false);

  const handleConfirm = async () => {
    if (!booking) return;
    setPaying(true);
    try {
      const result = await payBooking(booking.id, { auto_confirm: true });
      onPaid?.(result);
      onClose?.();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Payment failed',
        message: getErrorMessage(err),
      });
      onClose?.();
    } finally {
      setPaying(false);
    }
  };

  return (
    <ConfirmDialog
      open={Boolean(booking)}
      title={booking ? `Pay & confirm booking #${booking.id}?` : 'Pay & confirm?'}
      description={
        booking
          ? `Capture Razorpay test payment of ${formatCurrency(booking.total_amount)} for ${booking.customer_name} (${booking.registration_number}) and mark booking CONFIRMED.`
          : ''
      }
      confirmLabel={
        booking
          ? `Pay ${formatCurrency(booking.total_amount)}`
          : 'Pay & Confirm'
      }
      cancelLabel="Cancel"
      loading={paying}
      onConfirm={handleConfirm}
      onCancel={onClose}
    />
  );
}
