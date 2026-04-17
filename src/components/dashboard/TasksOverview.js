'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'

const STATUS_MAP = [
  { key: 'ASSIGNED', label: 'Assigned', color: '#2F80ED' },
  { key: 'PROCESSING', label: 'In Progress', color: '#FFA201' },
  { key: 'COMPLETED', label: 'Completed', color: '#1ABE17' },
  { key: 'ON_HOLD', label: 'On Hold', color: '#9D9D9D' },
  { key: 'REVISION', label: 'Revision', color: '#EF5E25' },
]

export default function TasksOverview({ tasks = [] }) {
  const data = STATUS_MAP.map(s => ({
    name: s.label,
    value: tasks.filter(t => t.status === s.key).length,
    color: s.color,
  })).filter(d => d.value > 0)

  const total = tasks.length
  const completed = tasks.filter(t => t.status === 'COMPLETED').length

  return (
    <div className="card card-body">
      <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--foreground)' }}>Tasks Overview</h3>
      <p className="text-xs mb-4" style={{ color: 'var(--gray-500)' }}>
        {total} Total Tasks · {completed} Completed
      </p>

      {total === 0 ? (
        <p className="text-sm text-center py-6" style={{ color: 'var(--gray-500)' }}>No tasks yet</p>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                dataKey="value"
                stroke="none"
                paddingAngle={2}
              >
                {data.map((d, i) => (
                  <Cell key={i} fill={d.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--card-border)', background: 'var(--card-bg)', color: 'var(--foreground)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                formatter={(v, n) => [v, n]}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2">
            {data.map(d => (
              <div key={d.name} className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                <span className="text-xs" style={{ color: 'var(--gray-500)' }}>{d.name}</span>
                <span className="text-xs font-bold ml-auto" style={{ color: 'var(--foreground)' }}>{d.value}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
