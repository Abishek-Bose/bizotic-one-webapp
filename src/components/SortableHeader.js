'use client'

import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react'

// Sortable table header. Click toggles asc → desc → none. Two modes:
//
// Default — emits a full <th> wrapper for use in a hand-rolled table:
//   <SortableHeader label="Name" field="name" sort={sort} onSort={setSort} />
//
// Bare mode — emits just the inner clickable label, for use inside a
// ResponsiveTable column's `label` slot (which already wraps in a <th>):
//   { key: 'name', label: <SortableHeader bare field="name" sort={sort} onSort={setSort}>Name</SortableHeader>, cell: ... }
//
// Both modes share the same active-state and click handling.

export default function SortableHeader({ label, field, sort, onSort, align = 'left', className = '', bare = false, children }) {
  const active = sort?.field === field
  const dir = active ? sort.dir : ''

  function handleClick() {
    if (!active) {
      onSort({ field, dir: 'asc' })
    } else if (dir === 'asc') {
      onSort({ field, dir: 'desc' })
    } else {
      onSort({ field: '', dir: '' })
    }
  }

  const Icon = active ? (dir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown

  const inner = (
    <span className="inline-flex items-center gap-1">
      {children ?? label}
      <Icon
        size={12}
        className={`transition-opacity ${active ? 'opacity-100 text-[var(--primary)]' : 'opacity-0 group-hover:opacity-50'}`}
      />
    </span>
  )

  if (bare) {
    return (
      <span className="cursor-pointer select-none group" onClick={handleClick}>
        {inner}
      </span>
    )
  }

  return (
    <th
      className={`px-4 py-3 text-${align} cursor-pointer select-none group ${className}`}
      onClick={handleClick}
    >
      {inner}
    </th>
  )
}
