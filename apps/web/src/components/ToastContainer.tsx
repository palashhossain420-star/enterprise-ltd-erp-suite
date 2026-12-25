import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import React from 'react';
import { useErp } from '../store/ErpContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useErp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone =
          toast.type === 'success'
            ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
            : toast.type === 'error'
              ? 'border-rose-200 bg-rose-50/95 text-rose-900'
              : toast.type === 'warning'
                ? 'border-amber-200 bg-amber-50/95 text-amber-900'
                : 'border-slate-200 bg-white/95 text-[#1d1d1f]';

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-xl ${tone}`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0071e3]" />
            )}
            <span className="flex-1 text-sm font-medium leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-0.5 opacity-60 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
