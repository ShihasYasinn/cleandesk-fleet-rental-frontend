import styles from './Input.module.css';

export default function Input({
  id,
  type = 'text',
  invalid = false,
  mono = false,
  leftIcon: LeftIcon = null,
  rightAdornment = null,
  className = '',
  ...rest
}) {
  const inputClasses = [
    styles.input,
    invalid ? styles.invalid : '',
    mono ? styles.mono : '',
    LeftIcon ? styles.hasLeftIcon : '',
    rightAdornment ? styles.hasRightIcon : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={styles.wrapper}>
      {LeftIcon && (
        <span className={styles.leftIcon} aria-hidden="true">
          <LeftIcon size={16} strokeWidth={1.75} />
        </span>
      )}
      <input
        id={id}
        type={type}
        className={inputClasses}
        aria-invalid={invalid || undefined}
        {...rest}
      />
      {rightAdornment && <span className={styles.rightIcon}>{rightAdornment}</span>}
    </div>
  );
}
