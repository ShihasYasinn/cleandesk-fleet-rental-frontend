import { useMemo, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, CreditCard } from 'lucide-react';
import Button from '../../../components/Button';
import ConfirmDialog from '../../../components/ConfirmDialog';
import Drawer from '../../../components/Drawer';
import FormField from '../../../components/FormField';
import Input from '../../../components/Input';
import StatusBadge from '../../../components/StatusBadge';
import { useToast } from '../../../hooks/useToast';
import { extractFieldErrors } from '../../../services/api';
import { getErrorMessage } from '../../../utils/errors';
import {
  addDaysIso,
  formatCurrency,
  formatDateRange,
  formatDateTime,
  getTodayIso,
} from '../../../utils/format';
import { calculateDays, calculateIncentive, calculateTotal } from '../../../utils/pricing';
import {
  isRequired,
  validateBookingDates,
  validateIndianPhone,
} from '../../../utils/validators';
import { createBooking, payBooking } from '../bookingsService';
import styles from './BookingDrawer.module.css';

function BookingDrawerBody({
  vehicle,
  initialStartDate = '',
  initialEndDate = '',
  onClose,
  onBooked,
}) {
  const { showToast } = useToast();

  const todayIso = getTodayIso();
  const defaultEndIso = addDaysIso(todayIso, 2);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(() => ({
    customer_name: '',
    customer_phone: '',
    start_date: initialStartDate || todayIso,
    end_date: initialEndDate || initialStartDate || defaultEndIso,
  }));
  const [errors, setErrors] = useState({});
  const [bannerError, setBannerError] = useState('');

  const [creating, setCreating] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [discardOpen, setDiscardOpen] = useState(false);

  const quote = useMemo(() => {
    const days = calculateDays(form.start_date, form.end_date);
    const dailyRate = Number(vehicle.daily_rate);
    const total = calculateTotal(days, dailyRate);
    const incentive = calculateIncentive(total);
    return { days, dailyRate, total, incentive };
  }, [form.start_date, form.end_date, vehicle]);

  const isDirty = useMemo(() => {
    if (createdBooking || paymentReceipt) return false;
    return (
      form.customer_name.trim().length > 0 ||
      form.customer_phone.trim().length > 0
    );
  }, [form.customer_name, form.customer_phone, createdBooking, paymentReceipt]);

  const requestClose = () => {
    if (creating || paying) return;
    if (isDirty) {
      setDiscardOpen(true);
      return;
    }
    onClose?.();
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (bannerError) setBannerError('');
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    const dateErrors = validateBookingDates(form.start_date, form.end_date);
    const nextErrors = {
      customer_name: isRequired(form.customer_name)
        ? ''
        : 'Customer name is required.',
      customer_phone: validateIndianPhone(form.customer_phone),
      start_date: dateErrors.start_date,
      end_date: dateErrors.end_date,
    };
    setErrors(nextErrors);
    setBannerError('');

    if (Object.values(nextErrors).some(Boolean)) return;

    setCreating(true);
    try {
      const booking = await createBooking({
        vehicle_id: vehicle.id,
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        start_date: form.start_date,
        end_date: form.end_date,
      });
      setCreatedBooking(booking);
      setPaymentError('');
      setStep(2);
      onBooked?.(booking);
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
      const msg = getErrorMessage(err);
      setBannerError(msg);
      showToast({
        type: 'error',
        title: 'Booking failed',
        message: msg,
      });
    } finally {
      setCreating(false);
    }
  };

  const handlePayAndConfirm = async () => {
    if (!createdBooking) return;
    setPaying(true);
    setPaymentError('');
    try {
      const { booking, payment } = await payBooking(createdBooking.id, {
        auto_confirm: true,
      });
      if (booking) setCreatedBooking(booking);
      setPaymentReceipt(payment || { status: 'CAPTURED' });
      onBooked?.(booking || createdBooking);
    } catch (err) {
      const msg = getErrorMessage(err);
      setPaymentError(msg);
      showToast({
        type: 'error',
        title: 'Payment failed',
        message: msg,
      });
    } finally {
      setPaying(false);
    }
  };

  const stepperHeader = (
    <div className={styles.stepper} aria-label="Booking progress">
      <div
        className={`${styles.stepItem} ${
          step === 1 ? styles.stepActive : styles.stepDone
        }`}
      >
        <span className={styles.stepNum} aria-hidden="true">
          {step > 1 ? <Check size={12} strokeWidth={2.2} /> : '1'}
        </span>
        <span>Details &amp; Quote</span>
      </div>
      <div className={styles.stepDivider} aria-hidden="true" />
      <div
        className={`${styles.stepItem} ${
          paymentReceipt
            ? styles.stepDone
            : step === 2
              ? styles.stepActive
              : ''
        }`}
      >
        <span className={styles.stepNum} aria-hidden="true">
          {paymentReceipt ? <Check size={12} strokeWidth={2.2} /> : '2'}
        </span>
        <span>Razorpay Checkout</span>
      </div>
    </div>
  );

  const renderFooter = () => {
    if (paymentReceipt) {
      return <Button onClick={onClose}>Done</Button>;
    }

    if (step === 1) {
      return (
        <div className={styles.footerSpread}>
          <Button variant="secondary" onClick={requestClose} disabled={creating}>
            Cancel
          </Button>
          <Button type="submit" form="booking-details-form" loading={creating}>
            Create Booking
          </Button>
        </div>
      );
    }

    const payableAmount = createdBooking?.total_amount ?? quote.total;

    return (
      <div className={styles.footerSpread}>
        <Button variant="secondary" onClick={onClose} disabled={paying}>
          Pay Later (Keep Pending)
        </Button>
        <Button icon={CreditCard} onClick={handlePayAndConfirm} loading={paying}>
          {paymentError
            ? `Retry Payment (${formatCurrency(payableAmount)})`
            : `Pay & Confirm Now (${formatCurrency(payableAmount)})`}
        </Button>
      </div>
    );
  };

  return (
    <>
      <Drawer
        open
        onClose={requestClose}
        title="Reserve vehicle"
        subtitle={`${vehicle.model_name} · ${vehicle.branch_name}`}
        subHeader={stepperHeader}
        footer={renderFooter()}
      >
        <div className={styles.vehicleSummary} style={{ marginBottom: 16 }}>
          <div>
            <div className={styles.vehicleModel}>{vehicle.model_name}</div>
            <div className={styles.vehicleMeta}>
              <span className={styles.mono}>{vehicle.registration_number}</span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.branch_name}</span>
            </div>
          </div>
          <div className={styles.vehicleRate}>
            {formatCurrency(vehicle.daily_rate)} / day
          </div>
        </div>

        {step === 1 && (
          <form
            id="booking-details-form"
            className={styles.stepPane}
            onSubmit={handleCreateBooking}
            noValidate
          >
            {bannerError && (
              <div className={styles.bannerError} role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>{bannerError}</span>
              </div>
            )}

            <FormField
              label="Customer name"
              htmlFor="bk-customer-name"
              required
              error={errors.customer_name}
            >
              <Input
                id="bk-customer-name"
                placeholder="Amit Patel"
                value={form.customer_name}
                invalid={Boolean(errors.customer_name)}
                onChange={(e) => updateField('customer_name', e.target.value)}
              />
            </FormField>

            <FormField
              label="Customer mobile"
              htmlFor="bk-customer-phone"
              required
              error={errors.customer_phone}
              hint="10-digit Indian mobile (e.g. +919876543210 or 9876543210)"
            >
              <Input
                id="bk-customer-phone"
                type="tel"
                inputMode="tel"
                maxLength={14}
                placeholder="+919876543210"
                value={form.customer_phone}
                invalid={Boolean(errors.customer_phone)}
                onChange={(e) =>
                  updateField(
                    'customer_phone',
                    e.target.value.replace(/[^\d+]/g, '')
                  )
                }
              />
            </FormField>

            <div className={styles.dateGrid}>
              <FormField
                label="Start date"
                htmlFor="bk-start-date"
                required
                error={errors.start_date}
              >
                <Input
                  id="bk-start-date"
                  type="date"
                  min={todayIso}
                  value={form.start_date}
                  invalid={Boolean(errors.start_date)}
                  onChange={(e) => updateField('start_date', e.target.value)}
                />
              </FormField>

              <FormField
                label="End date"
                htmlFor="bk-end-date"
                required
                error={errors.end_date}
              >
                <Input
                  id="bk-end-date"
                  type="date"
                  min={form.start_date || todayIso}
                  value={form.end_date}
                  invalid={Boolean(errors.end_date)}
                  onChange={(e) => updateField('end_date', e.target.value)}
                />
              </FormField>
            </div>

            <section className={styles.quotePanel} aria-label="Live rental quote">
              <div className={styles.quoteTitle}>Rental quote</div>
              <div className={styles.quoteRow}>
                <span>Total days (inclusive)</span>
                <span key={`d-${quote.days}`} className={styles.quoteValue}>
                  {quote.days} {quote.days === 1 ? 'day' : 'days'}
                </span>
              </div>
              <div className={styles.quoteRow}>
                <span>Daily rate</span>
                <span className={styles.quoteValue}>
                  {formatCurrency(quote.dailyRate)}
                </span>
              </div>
              <div className={`${styles.quoteRow} ${styles.quoteTotal}`}>
                <span>Estimated rental total</span>
                <span key={`t-${quote.total}`} className={styles.quoteValue}>
                  {formatCurrency(quote.total)}
                </span>
              </div>

              <div className={styles.incentiveBox}>
                <div className={styles.incentiveTop}>
                  <span>Coordinator incentive preview</span>
                  <span key={`i-${quote.incentive.amount}`} className={styles.quoteValue}>
                    {formatCurrency(quote.incentive.amount)}
                  </span>
                </div>
                <div className={styles.incentiveNote}>
                  Applied tier: {quote.incentive.tierLabel}
                </div>
              </div>
            </section>
          </form>
        )}

        {step === 2 && createdBooking && !paymentReceipt && (
          <div className={styles.stepPane}>
            {paymentError && (
              <div className={styles.bannerError} role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>{paymentError}</span>
              </div>
            )}

            <div className={styles.paymentBox}>
              <div className={styles.paymentHeader}>
                <span>Simulated Razorpay Checkout</span>
                <span className={styles.testModeBadge}>Razorpay Test Mode</span>
              </div>
              <p className={styles.paymentSub}>
                Booking <span className={styles.mono}>#{createdBooking.id}</span> has been
                created as <strong>PENDING</strong>. Complete payment now to confirm
                immediately or pay later.
              </p>
            </div>

            <div className={styles.summaryCard}>
              <div className={styles.quoteTitle}>Booking &amp; payment summary</div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Booking ID</span>
                <span className={`${styles.summaryVal} ${styles.mono}`}>
                  #{createdBooking.id}
                </span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Customer</span>
                <span className={styles.summaryVal}>
                  {createdBooking.customer_name} ({createdBooking.customer_phone})
                </span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Dates</span>
                <span className={styles.summaryVal}>
                  {formatDateRange(createdBooking.start_date, createdBooking.end_date)} (
                  {createdBooking.rental_days || quote.days} days)
                </span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Coordinator incentive</span>
                <span className={styles.summaryVal}>
                  {formatCurrency(createdBooking.coordinator_incentive)}
                </span>
              </div>
              <div className={`${styles.summaryRow} ${styles.quoteTotal}`}>
                <span>Amount payable</span>
                <span className={styles.summaryVal}>
                  {formatCurrency(createdBooking.total_amount)}
                </span>
              </div>
            </div>
          </div>
        )}

        {paymentReceipt && createdBooking && (
          <div className={styles.stepPane}>
            <div className={styles.successBox}>
              <div className={styles.receiptRow}>
                <div className={styles.successHeader}>
                  <CheckCircle2 size={20} strokeWidth={1.75} aria-hidden="true" />
                  <span>Payment captured</span>
                </div>
                <span className={styles.capturedBadge}>
                  {paymentReceipt.status || 'CAPTURED'}
                </span>
              </div>

              <div className={styles.receiptRow}>
                <span className={styles.paymentSub}>
                  Booking #{createdBooking.id} is now confirmed.
                </span>
                <StatusBadge status={createdBooking.status || 'CONFIRMED'} />
              </div>

              <div className={styles.refGrid}>
                <div>
                  <div className={styles.refLabel}>Payment ID</div>
                  <div className={styles.refVal}>
                    {paymentReceipt.payment_id || createdBooking.payment_ref || '—'}
                  </div>
                </div>
                <div>
                  <div className={styles.refLabel}>Order ID</div>
                  <div className={styles.refVal}>
                    {paymentReceipt.order_id || '—'}
                  </div>
                </div>
                <div>
                  <div className={styles.refLabel}>Amount paid</div>
                  <div className={styles.refVal}>
                    {formatCurrency(paymentReceipt.amount ?? createdBooking.total_amount)} (
                    {paymentReceipt.currency || 'INR'})
                  </div>
                </div>
                <div>
                  <div className={styles.refLabel}>Paid at</div>
                  <div className={styles.refVal}>
                    {paymentReceipt.paid_at ? formatDateTime(paymentReceipt.paid_at) : '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={discardOpen}
        title="Discard booking details?"
        description="Your entered customer details and quote will be cleared."
        confirmLabel="Discard"
        confirmVariant="danger"
        onConfirm={() => {
          setDiscardOpen(false);
          onClose?.();
        }}
        onCancel={() => setDiscardOpen(false)}
      />
    </>
  );
}

export default function BookingDrawer({
  open,
  vehicle,
  initialStartDate = '',
  initialEndDate = '',
  onClose,
  onBooked,
}) {
  if (!open || !vehicle) return null;
  return (
    <BookingDrawerBody
      key={`${vehicle.id}-${initialStartDate}-${initialEndDate}`}
      vehicle={vehicle}
      initialStartDate={initialStartDate}
      initialEndDate={initialEndDate}
      onClose={onClose}
      onBooked={onBooked}
    />
  );
}
