import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, AlertIcon, CloseIcon } from './icons';

interface ToastOptions {
  message: string;
  tone?: 'default' | 'success' | 'error';
  action?: { label: string; onClick: () => void };
  duration?: number;
}

interface ToastState extends ToastOptions {
  id: number;
}

const ToastContext = createContext<(options: ToastOptions) => void>(() => {});

/** Short, polite status messages (with an optional Undo) that replace the old browser alert() pop-ups. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((options: ToastOptions) => {
    if (timer.current) clearTimeout(timer.current);
    const id = Date.now();
    setToast({ ...options, id });
    timer.current = setTimeout(() => setToast(current => (current?.id === id ? null : current)), options.duration ?? (options.action ? 6000 : 3500));
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {createPortal(
        <div className="fixed inset-x-0 bottom-20 z-[60] lg:bottom-4 flex justify-center px-4 pointer-events-none" role="status" aria-live="polite">
          {toast && (
            <div key={toast.id} className="toast-animate-in pointer-events-auto flex items-center gap-3 max-w-md rounded-xl px-4 py-3 text-[13px] shadow-[var(--shadow-3)]" style={{ background: 'var(--ink-button)', color: 'var(--ink-button-text)' }}>
              {toast.tone === 'success' && <CheckIcon size={16} />}
              {toast.tone === 'error' && <AlertIcon size={16} />}
              <span className="min-w-0">{toast.message}</span>
              {toast.action && (
                <button
                  type="button"
                  className="ml-1 font-semibold underline-offset-2 hover:underline"
                  style={{ color: 'inherit' }}
                  onClick={() => {
                    toast.action?.onClick();
                    setToast(null);
                  }}
                >
                  {toast.action.label}
                </button>
              )}
              <button type="button" aria-label="Dismiss" className="-mr-1 opacity-70 hover:opacity-100" onClick={() => setToast(null)}>
                <CloseIcon size={14} />
              </button>
            </div>
          )}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
