'use client'

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'

const DEFAULT_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981']

export default function PipelineStagesChart({
  title,
  stages = [],
  variant = 'bars',
  height = 280,
  rightAdornment,
}) {
  if (variant === 'funnel') {
    const max = Math.max(...stages.map(s => s.count || 0), 1)
    return (
      <div className="card card-body">
        <div className="mb-4 flex items-start justify-between">
          {title && <h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3>}
          {rightAdornment}
        </div>
        <div className="space-y-2">
          {stages.map((s, i) => {
            const widthPct = Math.max((s.count / max) * 100, 8)
            const color = DEFAULT_COLORS[i % DEFAULT_COLORS.length]
            return (
              <div key={s.label} className="flex items-center gap-3">
                <div className="w-28 shrink-0 text-xs font-medium text-[var(--foreground)]">{s.label}</div>
                <div className="relative flex-1">
                  <div
                    className="flex h-9 items-center justify-between rounded px-3 text-xs font-medium text-white"
                    style={{ width: `${widthPct}%`, background: color }}
                  >
                    <span>{s.count}</span>
                    {s.value !== undefined && <span className="opacity-80">{s.value}</span>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // bars variant — horizontal bars
  return (
    <div className="card card-body">
      <div className="mb-4 flex items-start justify-between">
        {title && <h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3>}
        {rightAdornment}
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={stages} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" horizontal={false} />
          <XAxis type="number" stroke="var(--gray-500)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="label" stroke="var(--gray-500)" fontSize={11} tickLine={false} axisLine={false} width={90} />
          <Tooltip
            contentStyle={{
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Bar dataKey="count" radius={[0, 6, 6, 0]}>
            {stages.map((_, i) => (
              <Cell key={i} fill={DEFAULT_COLORS[i % DEFAULT_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
