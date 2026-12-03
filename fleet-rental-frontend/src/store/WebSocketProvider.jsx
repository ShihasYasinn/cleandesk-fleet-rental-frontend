import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { WebSocketContext } from './webSocketContext';

const BACKOFF_MS = [1000, 2000, 5000, 10000, 15000];
const DEDUPE_WINDOW_MS = 2000;

function getWebSocketUrl() {
  const base = (
    import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:8000'
  ).replace(/\/+$/, '');
  return base.endsWith('/ws/availability')
    ? `${base}/`
    : `${base}/ws/availability/`;
}

function mapEventToToast(event) {
  const message = event.message || '';
  switch (event.event_type) {
    case 'booking_created':
      return { type: 'info', title: 'New Booking', message };
    case 'booking_confirmed':
      return { type: 'success', title: 'Booking Confirmed', message };
    case 'booking_cancelled':
      return event.availability_released
        ? { type: 'warning', title: 'Availability Released', message }
        : { type: 'info', title: 'Booking Cancelled', message };
    case 'booking_completed':
      return { type: 'success', title: 'Booking Completed', message };
    default:
      return { type: 'info', title: 'Live Update', message };
  }
}

export default function WebSocketProvider({ children }) {
  const { isAuthenticated, accessToken, user } = useAuth();
  const { showToast } = useToast();

  const [socketState, setSocketState] = useState('disconnected');
  const [lastEvent, setLastEvent] = useState(null);

  const subscribersRef = useRef(new Set());
  const recentKeysRef = useRef(new Map());
  const userRef = useRef(user);
  const showToastRef = useRef(showToast);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  const subscribe = useCallback((callback) => {
    if (typeof callback !== 'function') return () => {};
    subscribersRef.current.add(callback);
    return () => {
      subscribersRef.current.delete(callback);
    };
  }, []);

  const authActive = Boolean(isAuthenticated && accessToken);

  useEffect(() => {
    if (!authActive) {
      return undefined;
    }

    let socket = null;
    let connectTimer = null;
    let reconnectTimer = null;
    let attempt = 0;
    let disposed = false;

    const wsUrl = getWebSocketUrl();

    const handleIncoming = (rawData) => {
      let event = null;
      try {
        event = JSON.parse(rawData);
      } catch {
        return;
      }

      if (!event || typeof event !== 'object' || !event.event_type) return;

      const currentUser = userRef.current;
      const isBranchManager =
        currentUser &&
        !currentUser.is_superuser &&
        currentUser.role === 'MANAGER';

      if (isBranchManager) {
        const eventBranch = String(event.branch_name || '').trim().toLowerCase();
        const userBranch = String(currentUser.branch_name || '').trim().toLowerCase();
        if (eventBranch && userBranch && eventBranch !== userBranch) {
          return;
        }
      }

      const now = Date.now();
      const dedupeKey = `${event.event_type}:${event.booking_id}:${event.booking_status}`;
      const lastSeen = recentKeysRef.current.get(dedupeKey);
      if (lastSeen && now - lastSeen < DEDUPE_WINDOW_MS) {
        return;
      }
      recentKeysRef.current.set(dedupeKey, now);

      // Prune stale dedupe keys
      for (const [key, ts] of recentKeysRef.current.entries()) {
        if (now - ts > DEDUPE_WINDOW_MS * 3) {
          recentKeysRef.current.delete(key);
        }
      }

      if (event.message) {
        showToastRef.current?.(mapEventToToast(event));
      }

      setLastEvent(event);
      subscribersRef.current.forEach((cb) => {
        try {
          cb(event);
        } catch {
          // Isolate subscriber errors
        }
      });
    };

    const scheduleReconnect = () => {
      if (disposed) return;
      const delayMs = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)];
      attempt += 1;
      reconnectTimer = setTimeout(connect, delayMs);
    };

    const connect = () => {
      if (disposed) return;
      setSocketState((prev) =>
        prev === 'reconnecting' ? 'reconnecting' : 'connecting'
      );

      try {
        socket = new WebSocket(wsUrl);
      } catch {
        setSocketState('reconnecting');
        scheduleReconnect();
        return;
      }

      socket.onopen = () => {
        if (disposed) {
          socket.close();
          return;
        }
        attempt = 0;
        setSocketState('connected');
      };

      socket.onmessage = (msg) => {
        if (disposed) return;
        handleIncoming(msg.data);
      };

      socket.onerror = () => {
        if (!disposed) {
          setSocketState('reconnecting');
        }
      };

      socket.onclose = () => {
        if (disposed) return;
        setSocketState('reconnecting');
        scheduleReconnect();
      };
    };

    // Short delay guards against React StrictMode double-mount opening duplicate sockets
    connectTimer = setTimeout(connect, 40);

    return () => {
      disposed = true;
      if (connectTimer) clearTimeout(connectTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        if (
          socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING
        ) {
          socket.close();
        }
      }
    };
  }, [authActive]);

  const connectionStatus = authActive ? socketState : 'disconnected';

  const value = useMemo(
    () => ({
      connectionStatus,
      lastEvent,
      subscribe,
    }),
    [connectionStatus, lastEvent, subscribe]
  );

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
}
