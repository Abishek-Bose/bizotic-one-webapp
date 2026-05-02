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

export default function ResponsiveTable({
  columns,
  rows,
  rowKey,
  onRowClick,
  actions,
  emptyState,
  loading,
  minTableWidth,
}) {
  const primaryCol = columns.find(c => c.primary)
  const subtitleCol = columns.find(c => c.subtitle)
  const fieldCols = columns.filter(c => !c.primary && !c.subtitle && !c.hideMobile)

  if (loading) return null

  const isEmpty = !rows || rows.length === 0
  if (isEmpty) return emptyState || null

  return (
    <>
      {/* Mobile: stacked cards */}
      <div className="md:hidden space-y-3">
        {rows.map(row => (
          <MobileTableCard
            key={rowKey(row)}
            title={primaryCol ? primaryCol.cell(row) : null}
            subtitle={subtitleCol ? subtitleCol.cell(row) : null}
            fields={fieldCols.map(c => ({ label: c.label, value: c.cell(row) }))}
            actions={actions ? actions(row) : null}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
          />
        ))}
      </div>

      {/* Desktop: real table */}
      <div className="hidden md:block card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={minTableWidth ? { minWidth: minTableWidth } : undefined}>
            <thead>
              <tr className="table-header">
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
              {rows.map(row => (
                <tr
                  key={rowKey(row)}
                  className="table-row"
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  style={onRowClick ? { cursor: 'pointer' } : undefined}
                >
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
