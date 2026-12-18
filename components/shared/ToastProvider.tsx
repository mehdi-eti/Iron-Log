'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  message: string;
  kind: ToastKind;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void;
  confirmAction: (options: ConfirmOptions) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const showToast = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const confirmAction = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const handleConfirmClose = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, confirmAction }}>
      {children}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed top-4 left-4 right-4 z-[80] flex flex-col items-center gap-2 pointer-events-none sm:left-6 sm:right-auto sm:w-96"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto w-full flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-xl backdrop-blur-md text-sm font-medium ${
                t.kind === 'success'
                  ? 'bg-emerald-950/90 text-emerald-100 border-emerald-700/60'
                  : t.kind === 'error'
                  ? 'bg-rose-950/90 text-rose-100 border-rose-700/60'
                  : t.kind === 'warning'
                  ? 'bg-amber-950/90 text-amber-100 border-amber-700/60'
                  : 'bg-slate-900/95 text-slate-100 border-slate-700/70'
              }`}
            >
              {t.kind === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
              {t.kind === 'error' && <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />}
              {t.kind === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />}
              {t.kind === 'info' && <Info className="w-5 h-5 text-[var(--accent)] shrink-0" />}
              <span className="flex-1 leading-relaxed">{t.message}</span>
              <button
                type="button"
                aria-label="بستن اعلان"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {confirmState && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => handleConfirmClose(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white dark:bg-[#141820] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl"
            >
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {confirmState.options.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {confirmState.options.message}
              </p>
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleConfirmClose(true)}
                  className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold transition-transform active:scale-[0.98] ${
                    confirmState.options.destructive
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90'
                  }`}
                >
                  {confirmState.options.confirmLabel ?? 'تأیید'}
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmClose(false)}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  {confirmState.options.cancelLabel ?? 'انصراف'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ToastContext.Provider>
  );
}
