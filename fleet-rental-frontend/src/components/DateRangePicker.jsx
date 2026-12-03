import { useId } from 'react';
import styles from './DateRangePicker.module.css';

export default function DateRangePicker({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  minDate,
}) {
  const startId = useId();
  const endId = useId();

  return (
    <div className={styles.range}>
      <div className={styles.field}>
        <label htmlFor={startId} className={styles.label}>
          Start date
        </label>
        <input
          id={startId}
          type="date"
          className={styles.input}
          value={startDate}
          min={minDate}
          onChange={(e) => onStartDateChange(e.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor={endId} className={styles.label}>
          End date
        </label>
        <input
          id={endId}
          type="date"
          className={styles.input}
          value={endDate}
          min={startDate || minDate}
          onChange={(e) => onEndDateChange(e.target.value)}
        />
      </div>
    </div>
  );
}
