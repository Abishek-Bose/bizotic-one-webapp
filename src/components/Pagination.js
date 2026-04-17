'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'

const LIMIT_OPTIONS = [10, 25, 50, 100]

export default function Pagination({ page, totalPages, onPageChange, total, limit, onLimitChange }) {
  if (totalPages <= 1 && !total) return null

  const pages = []
  const maxVisible = 5
  let start = Math.max(1, page - Math.floor(maxVisible / 2))
  let end = Math.min(totalPages, start + maxVisible - 1)
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1)
  }

  for (let i = start; i <= end; i++) {
    pages.push(i)
  }

  const from = total ? (page - 1) * (limit || 10) + 1 : null
  const to = total ? Math.min(page * (limit || 10), total) : null

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
          {total ? `Showing ${from} to ${to} of ${total} entries` : `Page ${page} of ${totalPages}`}
        </p>
        {onLimitChange && (
          <select
            value={limit || 10}
            onChange={e => onLimitChange(Number(e.target.value))}
            className="rounded border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-0.5 text-xs text-[var(--foreground)] outline-none"
          >
            {LIMIT_OPTIONS.map(n => (
              <option key={n} value={n}>{n} / page</option>
            ))}
          </select>
        )}
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-md p-1.5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ color: 'var(--menu-text)' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
          onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' }}
        >
          <ChevronLeft size={16} />
        </button>

        {start > 1 && (
          <>
            <button
              onClick={() => onPageChange(1)}
              className="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
              style={{ color: 'var(--menu-text)' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
              onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' }}
            >
              1
            </button>
            {start > 2 && <span className="px-1 text-xs" style={{ color: 'var(--gray-500)' }}>...</span>}
          </>
        )}

        {pages.map(p => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
            style={
              p === page
                ? { background: 'var(--primary)', color: '#fff' }
                : { color: 'var(--menu-text)' }
            }
            onMouseEnter={e => { if (p !== page) { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' } }}
            onMouseLeave={e => { if (p !== page) { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' } }}
          >
            {p}
          </button>
        ))}

        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="px-1 text-xs" style={{ color: 'var(--gray-500)' }}>...</span>}
            <button
              onClick={() => onPageChange(totalPages)}
              className="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
              style={{ color: 'var(--menu-text)' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
              onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' }}
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="rounded-md p-1.5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ color: 'var(--menu-text)' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
          onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' }}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
