/**
 * Toast Notification System
 * 
 * Global toast notifications with undo support for delete actions.
 * Provides a context and hook for triggering toasts from anywhere.
 */

import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { HiCheckCircle, HiXCircle, HiExclamation, HiInformationCircle, HiX } from 'react-icons/hi';

const ToastContext = createContext();

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

const icons = {
  success: HiCheckCircle,
  error: HiXCircle,
  warning: HiExclamation,
  info: HiInformationCircle
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);

  const addToast = useCallback((message, type = 'info', options = {}) => {
    const id = ++toastId.current;
    const toast = { id, message, type, ...options };
    setToasts(prev => [...prev, toast]);

    // Auto-dismiss after duration
    const duration = options.duration || 4000;
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);

    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}

      {/* Toast Container */}
      <div className="toast-container">
        {toasts.map(toast => {
          const Icon = icons[toast.type] || icons.info;
          return (
            <div key={toast.id} className={`toast toast-${toast.type}`}>
              <Icon className="toast-icon" />
              <span className="toast-message">{toast.message}</span>
              {toast.onUndo && (
                <button
                  className="toast-undo"
                  onClick={() => {
                    toast.onUndo();
                    removeToast(toast.id);
                  }}
                >
                  Undo
                </button>
              )}
              <button
                className="toast-close"
                onClick={() => removeToast(toast.id)}
              >
                <HiX />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
