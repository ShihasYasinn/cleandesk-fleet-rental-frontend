import styles from './EmptyState.module.css';

export default function EmptyState({
  icon: Icon = null,
  title,
  description = '',
  action = null,
  className = '',
}) {
  return (
    <div className={`${styles.empty} ${className}`.trim()}>
      {Icon && (
        <div className={styles.iconBox} aria-hidden="true">
          <Icon size={20} strokeWidth={1.75} />
        </div>
      )}
      <h3 className={styles.title}>{title}</h3>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
