import { Skeleton } from '../../../components/Skeleton';
import { formatCurrency } from '../../../utils/format';
import styles from './CoordinatorLeaderboard.module.css';

export default function CoordinatorLeaderboard({
  items = [],
  loading = false,
}) {
  const maxIncentive = items.reduce(
    (max, item) =>
      Math.max(max, Number(item.total_incentive ?? item.incentive_total ?? 0)),
    0
  );

  return (
    <section className={styles.card} aria-label="Coordinator Leaderboard">
      <div className={styles.header}>
        <h2 className={styles.title}>Coordinator Leaderboard</h2>
        <p className={styles.subtitle}>Ranked by incentive and branch revenue</p>
      </div>

      {loading ? (
        <div className={styles.list}>
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} height={34} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className={styles.empty}>No coordinator bookings recorded for this branch.</p>
      ) : (
        <ol className={styles.list}>
          {items.map((item, idx) => {
            const incentive = Number(
              item.total_incentive ?? item.incentive_total ?? 0
            );
            const bookingsCount =
              item.confirmed_or_completed_bookings ??
              item.total_bookings ??
              item.bookings_count ??
              0;
            const totalCount = item.total_bookings ?? bookingsCount;
            const pct =
              maxIncentive > 0 ? Math.round((incentive / maxIncentive) * 100) : 0;

            return (
              <li
                key={item.coordinator_id || item.name || idx}
                className={styles.item}
              >
                <div className={styles.topRow}>
                  <div className={styles.identity}>
                    <span className={styles.rank}>{idx + 1}</span>
                    <span className={styles.name}>
                      {item.name || item.coordinator_name}
                    </span>
                    <span className={styles.count}>
                      {bookingsCount}/{totalCount} bookings
                    </span>
                  </div>
                  <span className={styles.amount}>{formatCurrency(incentive)}</span>
                </div>
                {item.total_revenue !== undefined && (
                  <div className={styles.count}>
                    Revenue {formatCurrency(item.total_revenue)}
                  </div>
                )}
                <div className={styles.barTrack} aria-hidden="true">
                  <div className={styles.barFill} style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
