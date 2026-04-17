'use client'

import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react'

// Sortable table header cell. Click toggles asc → desc → none.
//
// Usage:
//   const [sort, setSort] = useState({ field: '', dir: '' })
//
//   <SortableHeader label="Name" field="name" sort={sort} onSort={setSort} />
//   <SortableHeader label="Date" field="date" sort={sort} onSort={setSort} align="right" />
//
// Then pass `sort.field` and `sort.dir` to your API as orderBy params.

export default function SortableHeader({ label, field, sort, onSort, align = 'left', className = '' }) {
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

  return (
    <th
      className={`px-4 py-3 text-${align} cursor-pointer select-none group ${className}`}
      onClick={handleClick}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <Icon
          size={12}
          className={`transition-opacity ${active ? 'opacity-100 text-[var(--primary)]' : 'opacity-0 group-hover:opacity-50'}`}
        />
      </span>
    </th>
  )
}
