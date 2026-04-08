'use client'

import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'

const DEFAULT_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4']

export default function DonutBreakdown({
  title,
  data = [],
  centerLabel,
  centerValue,
  colors = DEFAULT_COLORS,
  rightAdornment,
  height = 220,
}) {
  const total = data.reduce((sum, d) => sum + (d.value || 0), 0)

  return (
    <div className="card card-body">
      <div className="mb-3 flex items-start justify-between">
        {title && <h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3>}
        {rightAdornment}
      </div>

      <div className="relative">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={85}
              paddingAngle={2}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={colors[i % colors.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                borderRadius: 8,
                fontSize: 12,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        {(centerLabel || centerValue) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            {centerValue && <div className="text-xl font-bold text-[var(--foreground)]">{centerValue}</div>}
            {centerLabel && <div className="text-xs text-[var(--gray-500)]">{centerLabel}</div>}
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {data.map((d, i) => {
          const pct = total > 0 ? ((d.value / total) * 100).toFixed(1) : 0
          return (
            <div key={d.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: colors[i % colors.length] }}
                />
                <span className="text-[var(--foreground)]">{d.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[var(--gray-500)]">{d.displayValue ?? d.value}</span>
                <span className="font-medium text-[var(--foreground)]">{pct}%</span>
                {d.deltaPct !== undefined && (
                  <span className={`text-xs ${d.deltaPct >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {d.deltaPct >= 0 ? '+' : ''}{d.deltaPct}%
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
