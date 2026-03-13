'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useTheme } from '@/components/ThemeProvider'

export default function RevenueChart({ data, dataKey, xKey, title }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{title}</h3>
        <p className="mt-8 text-center text-sm text-zinc-400 dark:text-zinc-500">No data yet</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
      <h3 className="mb-4 text-sm font-medium text-zinc-700 dark:text-zinc-300">{title}</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#27272a' : '#e4e4e7'} />
          <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: isDark ? '#71717a' : '#a1a1aa' }} stroke={isDark ? '#3f3f46' : '#a1a1aa'} />
          <YAxis tick={{ fontSize: 12, fill: isDark ? '#71717a' : '#a1a1aa' }} stroke={isDark ? '#3f3f46' : '#a1a1aa'} />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
              background: isDark ? '#18181b' : '#fff',
              color: isDark ? '#fafafa' : '#18181b',
            }}
          />
          <Bar dataKey={dataKey} fill={isDark ? '#a1a1aa' : '#18181b'} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
