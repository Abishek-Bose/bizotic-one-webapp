'use client'

import { useState } from 'react'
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

export default function RowActions({ onEdit, onDelete, onView, items = [] }) {
  const [open, setOpen] = useState(false)

  const allItems = [
    ...(onView ? [{ label: 'View', icon: Eye, onClick: onView }] : []),
    ...(onEdit ? [{ label: 'Edit', icon: Pencil, onClick: onEdit }] : []),
    ...items,
    ...(onDelete ? [{ label: 'Delete', icon: Trash2, onClick: onDelete, danger: true }] : []),
  ]

  if (allItems.length === 0) return null

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="rounded p-1.5 text-[var(--gray-500)] transition-colors hover:bg-[var(--background)] hover:text-[var(--foreground)]"
        title="Actions"
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 dropdown-menu min-w-[140px]">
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
