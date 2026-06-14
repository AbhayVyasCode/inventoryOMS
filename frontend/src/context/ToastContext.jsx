import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CheckIcon, AlertIcon, InfoIcon } from '../components/icons.jsx';

/**
 * Toast notification system.
 *
 * Provides a `useToast` hook returning helpers to push success/error/info
 * toasts. Toasts render top-right, auto-dismiss after a timeout, and can be
 * dismissed manually. A single ToastProvider wraps the whole app.
 */

const ToastContext = createContext(null);

let idCounter = 0;
function nextId() {
  idCounter += 1;
  return idCounter;
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  // Track active timers so we can clear them on manual dismiss / unmount.
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = nextId();
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      push,
      dismiss,
      success: (msg, duration) => push(msg, 'success', duration),
      error: (msg, duration) => push(msg, 'error', duration ?? 6000),
      info: (msg, duration) => push(msg, 'info', duration),
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-container" role="region" aria-label="Notifications">
        {toasts.map((t) => {
          const Icon =
            t.type === 'success'
              ? CheckIcon
              : t.type === 'error'
              ? AlertIcon
              : InfoIcon;
          return (
            <div key={t.id} className={`toast toast--${t.type}`} role="alert">
              <span className="toast__icon" aria-hidden="true">
                <Icon size={14} />
              </span>
              <span className="toast__message">{t.message}</span>
              <button
                type="button"
                className="toast__close"
                aria-label="Dismiss notification"
                onClick={() => dismiss(t.id)}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/** Access the toast API. Must be used within a ToastProvider. */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
