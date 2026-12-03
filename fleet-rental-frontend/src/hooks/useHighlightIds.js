import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tracks temporarily highlighted entity IDs (e.g. vehicle_id or booking_id)
 * for live WebSocket feedback.
 * @param {number} [durationMs=2000]
 */
export function useHighlightIds(durationMs = 2000) {
  const [highlightedIds, setHighlightedIds] = useState({});
  const timersRef = useRef({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const flashId = useCallback(
    (id) => {
      if (id === undefined || id === null) return;
      const key = String(id);
      setHighlightedIds((prev) => ({ ...prev, [key]: true }));
      if (timersRef.current[key]) {
        clearTimeout(timersRef.current[key]);
      }
      timersRef.current[key] = setTimeout(() => {
        setHighlightedIds((prev) => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
      }, durationMs);
    },
    [durationMs]
  );

  return { highlightedIds, flashId };
}
