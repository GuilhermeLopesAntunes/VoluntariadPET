import { AlertCircle, CheckCircle2, X } from 'lucide-react'

export function ToastBanner({ toast, onDismiss }) {
  if (!toast?.message) return null

  const isError = toast.type === 'error'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className="fixed top-4 left-1/2 z-[60] w-[calc(100%-32px)] max-w-sm -translate-x-1/2"
    >
      <div
        className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-xs font-semibold shadow-lg backdrop-blur-md ${
          isError
            ? 'border-red-200 bg-red-50/95 text-red-800'
            : 'border-brand-border bg-white/95 text-stone-800'
        }`}
      >
        {isError ? (
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
        ) : (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-brand"
            aria-hidden="true"
          />
        )}
        <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar aviso"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-200/70 hover:text-stone-900 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
