import { ChevronDown } from 'lucide-react';
import styles from './Select.module.css';

export default function Select({
  id,
  options = [],
  placeholder = '',
  invalid = false,
  className = '',
  children,
  ...rest
}) {
  const selectClasses = [
    styles.select,
    invalid ? styles.invalid : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={styles.wrapper}>
      <select
        id={id}
        className={selectClasses}
        aria-invalid={invalid || undefined}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {children
          ? children
          : options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
      </select>
      <span className={styles.chevron} aria-hidden="true">
        <ChevronDown size={16} strokeWidth={1.75} />
      </span>
    </div>
  );
}
