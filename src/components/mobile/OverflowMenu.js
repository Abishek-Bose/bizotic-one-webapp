'use client'

import { useEffect, useRef, useState } from 'react'
import { MoreVertical } from 'lucide-react'

// `⋯` dropdown for collapsing a row's secondary actions. Used inside
// table rows / mobile cards to keep the action area compact.
//
// Usage:
//   <OverflowMenu>
//     <OverflowMenu.Item onClick={...}>Edit</OverflowMenu.Item>
//     <OverflowMenu.Item onClick={...} variant="danger">Delete</OverflowMenu.Item>
//   </OverflowMenu>
//
// Menu closes on outside click, Escape, or when an item is clicked.
// Stops click propagation so it doesn't trigger row onClick handlers.

export default function OverflowMenu({ children, align = 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    function onDoc(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    function onKey(e) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative inline-block" onClick={e => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="rounded p-1.5 transition-colors"
        style={{ color: 'var(--gray-500)' }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--background)'; e.currentTarget.style.color = 'var(--foreground)' }}
        onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--gray-500)' }}
        aria-haspopup="menu"
        aria-expanded={open}
        title="More actions"
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <div
          role="menu"
          onClick={() => setOpen(false)}
          className="absolute z-30 mt-1 min-w-[140px] py-1 rounded-lg"
          style={{
            top: '100%',
            [align]: 0,
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
          }}
        >
          {children}
        </div>
      )}
    </div>
  )
}

function Item({ onClick, variant, children, icon: Icon, disabled }) {
  const danger = variant === 'danger'
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className="flex items-center gap-2 w-full px-3 py-2 text-left text-sm transition-colors disabled:opacity-50"
      style={{ color: danger ? 'var(--danger)' : 'var(--foreground)' }}
      onMouseEnter={e => {
        if (disabled) return
        e.currentTarget.style.background = danger ? 'var(--danger-light)' : 'var(--background)'
      }}
      onMouseLeave={e => { e.currentTarget.style.background = '' }}
    >
      {Icon && <Icon size={14} />}
      {children}
    </button>
  )
}

OverflowMenu.Item = Item
