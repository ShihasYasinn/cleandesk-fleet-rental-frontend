import styles from './Skeleton.module.css';

export function Skeleton({ width = '100%', height = 16, className = '' }) {
  return (
    <div
      className={`${styles.skeleton} ${className}`.trim()}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard() {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={styles.row}>
        <Skeleton width="58%" height={18} />
        <Skeleton width={76} height={22} />
      </div>
      <Skeleton width="42%" height={14} />
      <div className={styles.row}>
        <Skeleton width="35%" height={14} />
        <Skeleton width="28%" height={18} />
      </div>
      <Skeleton width="100%" height={36} />
    </div>
  );
}

export default Skeleton;
