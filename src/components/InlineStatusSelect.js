'use client'

import { useState, useRef, useLayoutEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'

// Clickable status badge that opens an inline dropdown for instant status change.
//
// The menu is rendered in a portal with position: fixed so it floats above the
// page instead of being clipped by table `overflow` containers.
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
  const [pos, setPos] = useState(null)
  const btnRef = useRef(null)

  const current = options.find(o => o.value === value)
  const badgeClass = current?.className || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'

  const reposition = useCallback(() => {
    const el = btnRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const menuHeight = options.length * 36 + 8
    const flipUp = r.bottom + menuHeight > window.innerHeight && r.top > menuHeight
    setPos({
      left: r.left,
      top: flipUp ? r.top - menuHeight - 4 : r.bottom + 4,
    })
  }, [options.length])

  useLayoutEffect(() => {
    if (!open) return
    reposition()
    window.addEventListener('scroll', reposition, true)
    window.addEventListener('resize', reposition)
    return () => {
      window.removeEventListener('scroll', reposition, true)
      window.removeEventListener('resize', reposition)
    }
  }, [open, reposition])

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
        ref={btnRef}
        onClick={() => setOpen(v => !v)}
        disabled={updating}
        className={`rounded-full px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-opacity ${badgeClass} ${updating ? 'opacity-50' : 'hover:opacity-80'}`}
      >
        {updating ? '...' : (current?.label || value)}
      </button>

      {open && pos && createPortal(
        <>
          <div className="fixed inset-0 z-60" onClick={() => setOpen(false)} />
          <div
            className="fixed z-61 dropdown-menu min-w-32.5"
            style={{ left: pos.left, top: pos.top }}
          >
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
        </>,
        document.body
      )}
    </div>
  )
}
