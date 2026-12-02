import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useSalon();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'info'
              ? Info
              : CheckCircle2;

        const colorClasses =
          toast.type === 'error'
            ? 'bg-rose-950 text-rose-50 border-rose-800'
            : toast.type === 'info'
              ? 'bg-stone-900 text-stone-50 border-stone-700'
              : 'bg-emerald-950 text-emerald-50 border-emerald-800';

        return (
          <div
            key={toast.id}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg transition-all ${colorClasses}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1 font-medium">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 opacity-70 hover:opacity-100"
              aria-label="Cerrar notificación"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
