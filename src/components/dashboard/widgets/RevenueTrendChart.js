'use client'

import { useState } from 'react'
import {
  ResponsiveContainer, ComposedChart, Area, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'

const DEFAULT_TABS = ['Weekly', 'Monthly', 'Yearly']

export default function RevenueTrendChart({
  title,
  data = [],
  series = [],
  xKey = 'name',
  height = 280,
  tabs = DEFAULT_TABS,
  activeTab,
  onTabChange,
  rightAdornment,
  yFormatter,
}) {
  const [internalTab, setInternalTab] = useState(tabs[1] || tabs[0])
  const tab = activeTab ?? internalTab
  const setTab = onTabChange ?? setInternalTab

  return (
    <div className="card card-body">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3>
        <div className="flex items-center gap-2">
          {tabs.length > 0 && (
            <div className="flex items-center gap-1 rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-0.5">
              {tabs.map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${tab === t ? 'bg-[var(--card-bg)] text-[var(--foreground)] shadow' : 'text-[var(--gray-500)]'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          {rightAdornment}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            {series.filter(s => s.type === 'area').map(s => (
              <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={s.color} stopOpacity={0.4} />
                <stop offset="95%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" vertical={false} />
          <XAxis dataKey={xKey} stroke="var(--gray-500)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis stroke="var(--gray-500)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={yFormatter} />
          <Tooltip
            contentStyle={{
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={yFormatter ? v => yFormatter(v) : undefined}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {series.map(s => {
            if (s.type === 'area') {
              return (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  fill={`url(#grad-${s.key})`}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? '6 4' : undefined}
                />
              )
            }
            if (s.type === 'bar') {
              return <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} />
            }
            return (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dashed ? '6 4' : undefined}
                dot={false}
              />
            )
          })}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
