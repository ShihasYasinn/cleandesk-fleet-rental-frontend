import { AlertCircle } from 'lucide-react';
import styles from './FormField.module.css';

export default function FormField({
  label,
  htmlFor,
  required = false,
  error = '',
  hint = '',
  children,
  className = '',
}) {
  return (
    <div className={`${styles.field} ${className}`.trim()}>
      {label && (
        <div className={styles.labelRow}>
          <label className={styles.label} htmlFor={htmlFor}>
            {label}
            {required && (
              <span className={styles.required} aria-hidden="true">
                *
              </span>
            )}
          </label>
        </div>
      )}
      {children}
      {error ? (
        <div className={styles.error} role="alert">
          <AlertCircle size={13} strokeWidth={1.75} className={styles.errorIcon} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : hint ? (
        <div className={styles.hint}>{hint}</div>
      ) : null}
    </div>
  );
}
