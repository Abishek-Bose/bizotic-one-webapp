'use client'

import { useState, useEffect } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useTheme } from '@/components/ThemeProvider'

const TABS = ['Weekly', 'Monthly', 'Yearly']

export default function RevenueAnalytics() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [tab, setTab] = useState('Weekly')
  const [data, setData] = useState({ weekly: [], monthly: [], yearly: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/revenue/weekly').then(r => r.json()),
      fetch('/api/revenue/monthly').then(r => r.json()),
      fetch('/api/revenue/yearly').then(r => r.json()),
    ]).then(([w, m, y]) => {
      setData({ weekly: w.weekly || [], monthly: m.monthly || [], yearly: y.yearly || [] })
    }).finally(() => setLoading(false))
  }, [])

  const chartData = tab === 'Weekly' ? data.weekly : tab === 'Monthly' ? data.monthly : data.yearly
  const xKey = tab === 'Weekly' ? 'week' : tab === 'Monthly' ? 'month' : 'year'
  const totalRevenue = chartData.reduce((s, d) => s + (d.revenue || 0), 0)

  return (
    <div className="card card-body">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Revenue Analytics</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--gray-500)' }}>
            ₹{totalRevenue.toLocaleString()} Revenue (INR)
          </p>
        </div>
        <div className="flex gap-1">
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-3 py-1 rounded-md text-xs font-medium transition-colors"
              style={{
                background: tab === t ? 'var(--primary)' : 'transparent',
                color: tab === t ? '#fff' : 'var(--gray-500)',
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-[260px] flex items-center justify-center">
          <p className="text-sm" style={{ color: 'var(--gray-500)' }}>Loading...</p>
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-[260px] flex items-center justify-center">
          <p className="text-sm" style={{ color: 'var(--gray-500)' }}>No data yet</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E41F07" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#E41F07" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#161641' : '#E8E8E8'} />
            <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: isDark ? '#828997' : '#707070' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: isDark ? '#828997' : '#707070' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--card-border)', background: 'var(--card-bg)', color: 'var(--foreground)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
              formatter={(v) => [`₹${v.toLocaleString()}`, 'Revenue']}
            />
            <Area type="monotone" dataKey="revenue" stroke="#E41F07" strokeWidth={2} fill="url(#revGrad)" dot={{ r: 3, fill: '#E41F07', stroke: isDark ? '#0C0C20' : '#fff', strokeWidth: 2 }} activeDot={{ r: 5, fill: '#E41F07', stroke: isDark ? '#0C0C20' : '#fff', strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
