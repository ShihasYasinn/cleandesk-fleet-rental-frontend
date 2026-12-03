import { useEffect, useState } from 'react';
import styles from './KpiCard.module.css';

function useCountUp(targetValue, durationMs = 600) {
  const target = Number(targetValue) || 0;
  const prefersReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const [animatedValue, setAnimatedValue] = useState(prefersReduced ? target : 0);
  const [finishedInitial, setFinishedInitial] = useState(prefersReduced);

  useEffect(() => {
    if (prefersReduced || finishedInitial) return undefined;

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedValue(Math.round(target * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setFinishedInitial(true);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [durationMs, finishedInitial, prefersReduced, target]);

  return finishedInitial || prefersReduced ? target : animatedValue;
}

export default function KpiCard({
  label,
  value,
  formatter = (v) => String(v),
  subtext = '',
  icon: Icon = null,
  progressLabel = '',
  progressPercent = null,
}) {
  const animated = useCountUp(value, 600);
  const clampedPct =
    progressPercent === null
      ? null
      : Math.max(0, Math.min(100, Math.round(progressPercent)));

  return (
    <article className={styles.card}>
      <div className={styles.header}>
        <span className={styles.label}>{label}</span>
        {Icon && <Icon size={16} strokeWidth={1.75} className={styles.icon} aria-hidden="true" />}
      </div>

      <div className={styles.value}>{formatter(animated)}</div>

      {subtext && <div className={styles.subtext}>{subtext}</div>}

      {clampedPct !== null && (
        <div className={styles.progressWrap}>
          <div className={styles.progressRow}>
            <span>{progressLabel}</span>
            <span>{clampedPct}%</span>
          </div>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-valuenow={clampedPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={progressLabel || 'Utilization'}
          >
            <div className={styles.progressFill} style={{ width: `${clampedPct}%` }} />
          </div>
        </div>
      )}
    </article>
  );
}
