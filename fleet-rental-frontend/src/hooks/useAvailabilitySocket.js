import { useContext, useEffect, useRef } from 'react';
import { WebSocketContext } from '../store/webSocketContext';

/**
 * Subscribes a page or component to the single authenticated WebSocket connection
 * managed by WebSocketProvider.
 *
 * @param {(event: object) => void} [onEvent]
 * @returns {{
 *   connectionStatus: 'connecting' | 'connected' | 'reconnecting' | 'disconnected',
 *   lastEvent: object | null,
 *   subscribe: (cb: (event: object) => void) => () => void
 * }}
 */
export function useAvailabilitySocket(onEvent) {
  const ctx = useContext(WebSocketContext);
  if (!ctx) {
    throw new Error(
      'useAvailabilitySocket must be used within a WebSocketProvider'
    );
  }

  const onEventRef = useRef(onEvent);
  const hasHandler = typeof onEvent === 'function';

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!hasHandler) return undefined;
    return ctx.subscribe((event) => {
      onEventRef.current?.(event);
    });
  }, [ctx, hasHandler]);

  return ctx;
}
