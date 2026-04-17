'use client'

import { useState } from 'react'

// Clickable status badge that opens an inline dropdown for instant status change.
//
// Usage:
//   <InlineStatusSelect
//     value="NEW"
//     options={[
//       { value: 'NEW', label: 'New', className: 'bg-slate-100 text-slate-700' },
//       { value: 'CONTACTED', label: 'Contacted', className: 'bg-blue-100 text-blue-700' },
//     ]}
//     onChange={async (newStatus) => { await updateStatus(id, newStatus) }}
//   />

export default function InlineStatusSelect({ value, options = [], onChange }) {
  const [open, setOpen] = useState(false)
  const [updating, setUpdating] = useState(false)

  const current = options.find(o => o.value === value)
  const badgeClass = current?.className || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'

  async function handleSelect(newValue) {
    if (newValue === value) { setOpen(false); return }
    setOpen(false)
    setUpdating(true)
    try {
      await onChange?.(newValue)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen(v => !v)}
        disabled={updating}
        className={`rounded-full px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-opacity ${badgeClass} ${updating ? 'opacity-50' : 'hover:opacity-80'}`}
      >
        {updating ? '...' : (current?.label || value)}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1 z-20 dropdown-menu min-w-[130px]">
            {options.map(opt => (
              <button
                key={opt.value}
                onClick={() => handleSelect(opt.value)}
                className={`dropdown-item w-full text-left ${opt.value === value ? 'font-semibold' : ''}`}
              >
                <span className={`inline-block w-2 h-2 rounded-full mr-2 ${opt.dotClass || ''}`}
                  style={!opt.dotClass ? { background: opt.value === value ? 'var(--primary)' : 'var(--gray-300)' } : undefined}
                />
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
