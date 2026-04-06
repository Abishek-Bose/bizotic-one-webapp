export function SkeletonCard() {
  return (
    <div className="animate-pulse card card-body">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)' }} />
          <div className="mt-3 h-6 w-16 rounded" style={{ background: 'var(--gray-100)' }} />
        </div>
        <div className="h-10 w-10 rounded-full" style={{ background: 'var(--gray-100)' }} />
      </div>
      <div className="mt-3 h-2.5 w-24 rounded" style={{ background: 'var(--gray-100)' }} />
    </div>
  )
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="animate-pulse table-container">
      <div className="table-header px-4 py-3 flex gap-8">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 w-24 rounded" style={{ background: 'var(--gray-100)' }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="px-4 py-3.5 flex gap-8" style={{ borderBottom: '1px solid var(--table-border)' }}>
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="h-3 w-24 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function SkeletonChart() {
  return (
    <div className="animate-pulse card card-body">
      <div className="h-3 w-32 rounded mb-4" style={{ background: 'var(--gray-100)' }} />
      <div className="flex items-end gap-3 h-[250px] pt-8">
        {[40, 65, 45, 80, 55, 70, 50, 60].map((h, i) => (
          <div key={i} className="flex-1 rounded-t" style={{ height: `${h}%`, background: 'var(--gray-100)', opacity: 0.5 }} />
        ))}
      </div>
    </div>
  )
}

export function SkeletonPage() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-6 w-40 rounded" style={{ background: 'var(--gray-100)' }} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
      <SkeletonTable />
    </div>
  )
}
