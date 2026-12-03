import styles from './PaymentBadge.module.css';

export default function PaymentBadge({ paymentRef }) {
  if (paymentRef) {
    return (
      <span className={`${styles.badge} ${styles.paid}`}>
        <span className={styles.dot} aria-hidden="true" />
        <span>Paid</span>
        <span aria-hidden="true">·</span>
        <span className={styles.ref}>{paymentRef}</span>
      </span>
    );
  }

  return (
    <span className={`${styles.badge} ${styles.unpaid}`}>
      <span className={styles.dot} aria-hidden="true" />
      <span>Unpaid</span>
    </span>
  );
}
