'use client'

import { useEffect } from 'react'
import { AlertTriangle, X } from 'lucide-react'

// Branded confirmation dialog — replaces window.confirm() for destructive
// actions. Controlled: render with `open`, provide onConfirm/onCancel.
export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') onCancel?.() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-sm overflow-hidden">
        <div className="flex items-start justify-between border-b border-[var(--card-border)] px-5 py-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--foreground)]">
            {danger && <AlertTriangle size={16} className="text-red-500" />}
            {title}
          </h2>
          <button onClick={onCancel} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4">
          {typeof message === 'string'
            ? <p className="text-sm text-[var(--gray-500)]">{message}</p>
            : message}
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--card-border)] px-5 py-3">
          <button onClick={onCancel} disabled={busy} className="btn btn-secondary">
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className={danger
              ? 'rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50'
              : 'btn btn-primary'}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
