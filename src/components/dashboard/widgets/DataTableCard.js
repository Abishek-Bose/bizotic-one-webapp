'use client'

import { useState } from 'react'

export default function DataTableCard({
  title,
  columns = [],
  rows = [],
  tabs,
  defaultTab,
  onTabChange,
  cta,
  emptyMessage = 'No data available',
  loading = false,
}) {
  const [internalTab, setInternalTab] = useState(defaultTab ?? tabs?.[0]?.value)
  const tab = onTabChange ? defaultTab : internalTab
  const setTab = onTabChange ?? setInternalTab

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[var(--card-border)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3>
        <div className="flex items-center gap-3">
          {tabs && tabs.length > 0 && (
            <div className="flex items-center gap-1 rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-0.5">
              {tabs.map(t => (
                <button
                  key={t.value}
                  onClick={() => setTab(t.value)}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${tab === t.value ? 'bg-[var(--card-bg)] text-[var(--foreground)] shadow' : 'text-[var(--gray-500)]'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          {cta}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              {columns.map(col => (
                <th
                  key={col.key}
                  className={`px-5 py-3 text-xs font-medium uppercase tracking-wider text-[var(--gray-500)] ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, r) => (
                <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                  {columns.map((_, c) => (
                    <td key={c} className="px-5 py-3.5">
                      <div className="h-3 w-24 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-5 py-12 text-center text-sm text-[var(--gray-500)]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={row.id || idx} className="table-row">
                  {columns.map(col => (
                    <td
                      key={col.key}
                      className={`px-5 py-3 ${col.align === 'right' ? 'text-right' : 'text-left'} text-[var(--foreground)]`}
                    >
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
