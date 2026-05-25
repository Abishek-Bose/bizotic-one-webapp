'use client'

import MobileTableCard from './MobileTableCard'

// Single config-driven list that renders as a real <table> from `md` up
// and as a stack of <MobileTableCard> below `md`. Pages keep one source
// of truth for columns + rows and stop having to maintain two layouts.
//
// columns: array of {
//   key:        unique id (used as React key)
//   label:      column header text
//   cell:       (row) => ReactNode — renders the value
//   primary:    show as the card title on mobile (only one column should be primary)
//   subtitle:   show as the card subtitle on mobile
//   hideMobile: true → omit from the mobile card body entirely
//   className:  optional <td> class name on desktop
//   align:      'left' | 'right' — text-align on desktop only
// }
//
// Columns without primary/subtitle/hideMobile become field rows in the
// mobile card.
//
// rows:        array of row data
// rowKey:      (row) => string — unique key per row
// onRowClick:  optional row handler (also fires on mobile-card tap)
// actions:     (row) => ReactNode — extra column on desktop, slot on mobile card
// emptyState:  ReactNode rendered when rows.length === 0 (and not loading)
// loading:     boolean — caller controls skeleton; we just render nothing
//
// Selection (all optional — no checkboxes render unless `selectable`):
//   selectable:    boolean — enable the checkbox column / card checkbox
//   selectedKeys:  Set<string> of selected row keys
//   onToggle:      (key) => void — toggle one row
//   onToggleAll:   (keys[], allSelected) => void — toggle the visible page

export default function ResponsiveTable({
  columns,
  rows,
  rowKey,
  onRowClick,
  actions,
  emptyState,
  loading,
  minTableWidth,
  selectable = false,
  selectedKeys,
  onToggle,
  onToggleAll,
}) {
  const primaryCol = columns.find(c => c.primary)
  const subtitleCol = columns.find(c => c.subtitle)
  const fieldCols = columns.filter(c => !c.primary && !c.subtitle && !c.hideMobile)

  if (loading) return null

  const isEmpty = !rows || rows.length === 0
  if (isEmpty) return emptyState || null

  const selected = selectedKeys instanceof Set ? selectedKeys : new Set(selectedKeys || [])
  const pageKeys = rows.map(rowKey)
  const allSelected = selectable && pageKeys.length > 0 && pageKeys.every(k => selected.has(k))
  const stop = (e) => e.stopPropagation()

  return (
    <>
      {/* Mobile: stacked cards */}
      <div className="md:hidden space-y-3">
        {rows.map(row => {
          const key = rowKey(row)
          return (
            <div key={key} className="flex items-start gap-2">
              {selectable && (
                <input
                  type="checkbox"
                  checked={selected.has(key)}
                  onChange={() => onToggle?.(key)}
                  className="mt-4 h-4 w-4 shrink-0 rounded border-[var(--card-border)]"
                  aria-label="Select row"
                />
              )}
              <div className="min-w-0 flex-1">
                <MobileTableCard
                  title={primaryCol ? primaryCol.cell(row) : null}
                  subtitle={subtitleCol ? subtitleCol.cell(row) : null}
                  fields={fieldCols.map(c => ({ label: c.label, value: c.cell(row) }))}
                  actions={actions ? actions(row) : null}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Desktop: real table */}
      <div className="hidden md:block card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={minTableWidth ? { minWidth: minTableWidth } : undefined}>
            <thead>
              <tr className="table-header">
                {selectable && (
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() => onToggleAll?.(pageKeys, allSelected)}
                      className="h-4 w-4 rounded border-[var(--card-border)]"
                      aria-label="Select all on this page"
                    />
                  </th>
                )}
                {columns.map(c => (
                  <th
                    key={c.key}
                    className={`px-4 py-3 font-semibold whitespace-nowrap ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                    style={{ color: 'var(--gray-500)' }}
                  >
                    {c.label}
                  </th>
                ))}
                {actions && (
                  <th className="px-4 py-3 text-right font-semibold whitespace-nowrap" style={{ color: 'var(--gray-500)' }}>
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const _key = rowKey(row)
                return (
                <tr
                  key={_key}
                  className="table-row"
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  style={onRowClick ? { cursor: 'pointer' } : undefined}
                >
                  {selectable && (
                    <td className="px-4 py-3 w-10" onClick={stop}>
                      <input
                        type="checkbox"
                        checked={selected.has(_key)}
                        onChange={() => onToggle?.(_key)}
                        className="h-4 w-4 rounded border-[var(--card-border)]"
                        aria-label="Select row"
                      />
                    </td>
                  )}
                  {columns.map(c => (
                    <td
                      key={c.key}
                      className={`px-4 py-3 ${c.align === 'right' ? 'text-right' : ''} ${c.className || ''}`}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                  {actions && (
                    <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                      {actions(row)}
                    </td>
                  )}
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
