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
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
    >
      <div
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg border transition-all ${
          toast.tone === 'error'
            ? 'bg-rose-50 text-rose-800 border-rose-200'
            : 'bg-slate-900 text-white border-slate-800'
        }`}
      >
        {toast.tone === 'error' ? (
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        )}
        <span className="whitespace-nowrap">{toast.text}</span>
      </div>
    </div>
  );
};
