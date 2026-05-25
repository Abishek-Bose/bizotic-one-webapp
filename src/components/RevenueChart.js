'use client'

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useTheme } from '@/components/ThemeProvider'

export default function RevenueChart({ data, dataKey, xKey, title }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  if (!data || data.length === 0) {
    return (
      <div className="card card-body">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{title}</h3>
        <p className="mt-8 text-center text-sm" style={{ color: 'var(--gray-500)' }}>No data yet</p>
      </div>
    )
  }

  return (
    <div className="card card-body">
      <h3 className="mb-4 text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{title}</h3>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id={`grad-${title.replace(/\s/g, '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#14B8A6" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1a1a35' : '#E8E8E8'} />
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 11, fill: isDark ? '#8a8aa0' : '#707070' }}
            stroke={isDark ? '#1a1a35' : '#E8E8E8'}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: isDark ? '#8a8aa0' : '#707070' }}
            stroke={isDark ? '#1a1a35' : '#E8E8E8'}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 6,
              border: `1px solid ${isDark ? '#1a1a35' : '#E8E8E8'}`,
              background: isDark ? '#0C0C20' : '#fff',
              color: isDark ? '#e0e0e0' : '#1F2020',
              boxShadow: isDark ? '0px 4px 12px rgba(0,0,0,0.3)' : '0px 4px 12px rgba(219,219,219,0.4)',
            }}
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke="#14B8A6"
            strokeWidth={2}
            fill={`url(#grad-${title.replace(/\s/g, '')})`}
            dot={{ r: 3, fill: '#14B8A6', stroke: isDark ? '#0C0C20' : '#fff', strokeWidth: 2 }}
            activeDot={{ r: 5, fill: '#14B8A6', stroke: isDark ? '#0C0C20' : '#fff', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
