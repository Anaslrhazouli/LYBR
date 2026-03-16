import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle, CircleXmark, CircleInfo, Xmark } from '../components/icons';

const ToastContext = createContext(null);

let toastId = 0;

const variantConfig = {
  success: {
    bg: 'bg-dark',
    icon: CheckCircle,
  },
  error: {
    bg: 'bg-primary',
    icon: CircleXmark,
  },
  info: {
    bg: 'bg-dark/80',
    icon: CircleInfo,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ message, variant = 'success', duration = 4000 }) => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, message, variant }]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }

    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
          {toasts.map((toast) => (
            <Toast key={toast.id} toast={toast} onDismiss={() => removeToast(toast.id)} />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

function Toast({ toast, onDismiss }) {
  const config = variantConfig[toast.variant] || variantConfig.success;
  const Icon = config.icon;

  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-lg
        text-sm font-medium text-white animate-fade-up ${config.bg}`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span className="flex-1">{toast.message}</span>
      <button
        onClick={onDismiss}
        className="shrink-0 opacity-70 hover:opacity-100 transition-opacity"
        aria-label="Dismiss"
      >
        <Xmark className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
