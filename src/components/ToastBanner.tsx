import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastBanner({ toasts, onDismiss }: ToastBannerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 max-w-sm ml-auto pointer-events-none no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClass =
          toast.type === 'success'
            ? 'border-emerald-600/40 bg-emerald-50 text-emerald-950 dark:bg-[#111c16] dark:text-emerald-200 dark:border-emerald-500/35'
            : toast.type === 'error'
              ? 'border-red-600/40 bg-red-50 text-red-950 dark:bg-[#1d1212] dark:text-red-200 dark:border-red-500/35'
              : 'border-[#b88c1e]/45 bg-[#fcf8eb] text-[#3a2a0b] dark:bg-[#1c1810] dark:text-[#eed992] dark:border-[#d5aa36]/40';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-lg text-sm font-medium transition-all ${toneClass}`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />}
            {toast.type === 'info' && <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#956d15] dark:text-[#e3c15b]" />}
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="opacity-70 hover:opacity-100 p-0.5 -m-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
