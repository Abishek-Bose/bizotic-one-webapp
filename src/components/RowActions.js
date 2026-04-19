'use client'

import { useState, useRef, useEffect } from 'react'
import { MoreVertical, Pencil, Trash2, Eye } from 'lucide-react'

// Three-dot kebab menu for table rows. Replaces inline Pencil + Trash icons.
//
// Usage:
//   <RowActions
//     onEdit={() => handleEdit(row)}
//     onDelete={() => handleDelete(row.id)}
//     onView={() => router.push(`/admin/deals/${row.id}`)}
//     items={[{ label: 'Download', icon: Download, onClick: () => {} }]}
//   />

const MENU_WIDTH = 160
const MENU_OFFSET = 4

export default function RowActions({ onEdit, onDelete, onView, items = [] }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const btnRef = useRef(null)

  const allItems = [
    ...(onView ? [{ label: 'View', icon: Eye, onClick: onView }] : []),
    ...(onEdit ? [{ label: 'Edit', icon: Pencil, onClick: onEdit }] : []),
    ...items,
    ...(onDelete ? [{ label: 'Delete', icon: Trash2, onClick: onDelete, danger: true }] : []),
  ]

  useEffect(() => {
    if (!open) return
    function updatePosition() {
      const rect = btnRef.current?.getBoundingClientRect()
      if (!rect) return
      const top = rect.bottom + MENU_OFFSET
      // Right-align the menu to the button, clamped to viewport.
      const left = Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8))
      setPos({ top, left })
    }
    updatePosition()
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
    return () => {
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open])

  if (allItems.length === 0) return null

  return (
    <div className="inline-block">
      <button
        ref={btnRef}
        onClick={() => setOpen(v => !v)}
        className="rounded p-1.5 text-[var(--gray-500)] transition-colors hover:bg-[var(--background)] hover:text-[var(--foreground)]"
        title="Actions"
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div
            className="fixed z-[70] dropdown-menu"
            style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
          >
            {allItems.map((item, i) => {
              const Icon = item.icon
              return (
                <button
                  key={i}
                  onClick={() => { setOpen(false); item.onClick?.() }}
                  className={`dropdown-item w-full text-left ${item.danger ? 'text-red-600 hover:!bg-red-50 dark:hover:!bg-red-950' : ''}`}
                >
                  {Icon && <Icon size={14} />}
                  {item.label}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
