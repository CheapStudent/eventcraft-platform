import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  if (!toast?.message) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all ${
        isError
          ? 'border-red-200 bg-red-600 text-white'
          : 'border-emerald-200 bg-emerald-600 text-white'
      }`}
    >
      {isError ? (
        <AlertCircle className="h-5 w-5 shrink-0" />
      ) : (
        <CheckCircle2 className="h-5 w-5 shrink-0" />
      )}
      <p className="text-sm font-medium">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close notification"
        className="ml-1 rounded-md p-1 opacity-80 hover:bg-white/15 hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
