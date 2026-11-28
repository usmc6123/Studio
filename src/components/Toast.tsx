import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { ToastMessage } from '../types/design';

interface ToastProps {
  toast: ToastMessage | null;
}

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
    >
      <div
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg border transition-all ${
          toast.tone === 'error'
            ? 'bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
            : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
        }`}
      >
        {toast.tone === 'error' ? (
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
        )}
        <span className="whitespace-nowrap">{toast.text}</span>
      </div>
    </div>
  );
};
