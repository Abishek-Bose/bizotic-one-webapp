'use client'

const STAGES = [
  { key: 'ASSIGNED', label: 'Assigned', color: '#2F80ED' },
  { key: 'PROCESSING', label: 'In Progress', color: '#FFA201' },
  { key: 'REVISION', label: 'Revision', color: '#EF5E25' },
  { key: 'COMPLETED', label: 'Completed', color: '#1ABE17' },
  { key: 'ON_HOLD', label: 'On Hold', color: '#9D9D9D' },
]

export default function TaskPipeline({ tasks = [] }) {
  const total = tasks.length || 1
  const stages = STAGES.map(s => {
    const count = tasks.filter(t => t.status === s.key).length
    return { ...s, count, pct: Math.round((count / total) * 100) }
  })

  return (
    <div className="card card-body">
      <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--foreground)' }}>Task Pipeline</h3>

      {tasks.length === 0 ? (
        <p className="text-sm text-center py-6" style={{ color: 'var(--gray-500)' }}>No tasks yet</p>
      ) : (
        <div className="space-y-4">
          {/* Stacked bar */}
          <div className="flex h-3 rounded-full overflow-hidden" style={{ background: 'var(--background)' }}>
            {stages.filter(s => s.count > 0).map(s => (
              <div
                key={s.key}
                style={{ width: `${s.pct}%`, background: s.color, minWidth: s.count > 0 ? 8 : 0 }}
                title={`${s.label}: ${s.count}`}
              />
            ))}
          </div>

          {/* Stage rows */}
          <div className="space-y-2.5">
            {stages.map(s => (
              <div key={s.key} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                  <span className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>{s.label}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold" style={{ color: 'var(--foreground)' }}>{s.count}</span>
                  <span className="text-[11px] w-10 text-right" style={{ color: 'var(--gray-500)' }}>{s.pct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
