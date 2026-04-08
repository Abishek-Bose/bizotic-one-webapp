export default function DashboardGridLayout({
  header,
  kpis,
  main,
  side,
  stages,
  table,
  footerRow,
}) {
  return (
    <div className="space-y-6">
      {header && <div>{header}</div>}

      {kpis && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis}
        </div>
      )}

      {(main || side) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {main && <div className="lg:col-span-2">{main}</div>}
          {side && <div>{side}</div>}
        </div>
      )}

      {stages && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {stages}
        </div>
      )}

      {table && <div>{table}</div>}

      {footerRow && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {footerRow}
        </div>
      )}
    </div>
  )
}
