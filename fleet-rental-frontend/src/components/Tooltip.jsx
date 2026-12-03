import { useId } from 'react';
import styles from './Tooltip.module.css';

/**
 * Lightweight accessible tooltip for disabled buttons and terse indicators.
 */
export default function Tooltip({ content, fullWidth = false, children }) {
  const id = useId();
  if (!content) return children;

  return (
    <span
      className={`${styles.container} ${fullWidth ? styles.fullWidth : ''}`.trim()}
      aria-describedby={id}
      tabIndex={0}
    >
      {children}
      <span id={id} role="tooltip" className={styles.bubble}>
        {content}
      </span>
    </span>
  );
}
