'use client'

import { X } from 'lucide-react'

// Sticky "N selected" bar shown while a list selection exists.
// actions: array of { label, icon?, onClick, danger? }
export default function BulkActionBar({ count, actions = [], onClear, children }) {
  if (!count) return null
  return (
    <div className="sticky bottom-4 z-30 mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] px-4 py-2 shadow-lg">
      <span className="text-sm font-medium text-[var(--foreground)]">{count} selected</span>
      <span className="mx-1 h-4 w-px bg-[var(--card-border)]" />
      {actions.map((a) => {
        const Icon = a.icon
        return (
          <button
            key={a.label}
            onClick={a.onClick}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
              a.danger
                ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950'
                : 'text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]'
            }`}
          >
            {Icon && <Icon size={14} />} {a.label}
          </button>
        )
      })}
      {children}
      <button onClick={onClear} className="ml-1 rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]" aria-label="Clear selection">
        <X size={16} />
      </button>
    </div>
  )
}
