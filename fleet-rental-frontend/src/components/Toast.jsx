import { useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import styles from './Toast.module.css';

const TOAST_DURATION_MS = 4000;

const ICON_BY_TYPE = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export default function Toast({ toast, onDismiss }) {
  const { id, type = 'info', title, message } = toast;
  const Icon = ICON_BY_TYPE[type] || Info;
  const [paused, setPaused] = useState(false);
  const [remainingMs, setRemainingMs] = useState(TOAST_DURATION_MS);
  const lastTickRef = useRef(null);

  useEffect(() => {
    if (paused) return undefined;

    lastTickRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      setRemainingMs((prev) => {
        const next = prev - delta;
        if (next <= 0) {
          clearInterval(interval);
          onDismiss(id);
          return 0;
        }
        return next;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [paused, id, onDismiss]);

  const progressRatio = Math.max(0, Math.min(1, remainingMs / TOAST_DURATION_MS));

  return (
    <div
      className={`${styles.toast} ${styles[type] || styles.info}`}
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Icon size={17} strokeWidth={1.75} className={styles.icon} aria-hidden="true" />
      <div className={styles.body}>
        {title && <div className={styles.title}>{title}</div>}
        {message && <div className={styles.message}>{message}</div>}
      </div>
      <button
        type="button"
        className={styles.closeBtn}
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
      >
        <X size={14} strokeWidth={1.75} />
      </button>
      <div className={styles.progressTrack} aria-hidden="true">
        <div
          className={styles.progressBar}
          style={{ transform: `scaleX(${progressRatio})` }}
        />
      </div>
    </div>
  );
}
