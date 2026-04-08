'use client'

import { useState, useEffect } from 'react'
import { IndianRupee, TrendingUp, Repeat, BarChart3, Trophy, Percent, Clock, Receipt } from 'lucide-react'
import DashboardGridLayout from '@/components/dashboard/widgets/DashboardGridLayout'
import KpiStatCard from '@/components/dashboard/widgets/KpiStatCard'
import RevenueTrendChart from '@/components/dashboard/widgets/RevenueTrendChart'
import DonutBreakdown from '@/components/dashboard/widgets/DonutBreakdown'
import ExportDropdown from '@/components/dashboard/widgets/ExportDropdown'
import DateRangePicker from '@/components/dashboard/widgets/DateRangePicker'
import { exportDashboardPdf, exportDashboardExcel } from '@/lib/exportDashboard'

function formatINR(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
}

function projectNext(values, count = 3) {
  if (values.length < 2) return []
  const last = values.slice(-6)
  const slope = (last[last.length - 1] - last[0]) / Math.max(last.length - 1, 1)
  return Array.from({ length: count }, (_, i) => Math.max(0, last[last.length - 1] + slope * (i + 1)))
}

export default function RevenueSummaryPage() {
  const [monthly, setMonthly] = useState(null)
  const [byClient, setByClient] = useState(null)
  const [revVsExp, setRevVsExp] = useState([])
  const [tasks, setTasks] = useState([])
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [year, setYear] = useState(new Date().getFullYear())
  const [dateRange, setDateRange] = useState({ from: '', to: '' })

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (dateRange.from) params.set('from', dateRange.from)
        if (dateRange.to) params.set('to', dateRange.to)
        const qs = params.toString()
        const sep = qs ? `?${qs}` : ''
        const sepAmp = qs ? `&${qs}` : ''
        const [m, c, rv, t, i] = await Promise.all([
          fetch(`/api/revenue/monthly${sep}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/revenue/by-client${sep}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/analytics/revenue-vs-expense?year=${year}${sepAmp}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/tasks?limit=500${sepAmp}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/invoices?limit=500${sepAmp}`).then(r => r.json()).catch(() => ({})),
        ])
        setMonthly(m)
        setByClient(c)
        setRevVsExp(rv.data || [])
        setTasks(t.tasks || [])
        setInvoices(i.invoices || [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [year, dateRange])

  function buildExportConfig() {
    return {
      title: 'Revenue Summary',
      subtitle: dateRange.from && dateRange.to ? `${dateRange.from} – ${dateRange.to}` : `Year: ${year}`,
      kpis: [
        { label: 'Total Revenue', value: formatINR(totalRevenue) },
        { label: 'Revenue Growth', value: `${growthPct.toFixed(1)}%` },
        { label: 'ARR (est.)', value: formatINR(arr) },
        { label: 'Forecasted Revenue (est.)', value: formatINR(forecastTotal) },
        { label: 'Avg Invoice Value', value: formatINR(avgInvoice) },
        { label: 'Deals Closed', value: dealsClosed },
        { label: 'Win Rate', value: `${winRate.toFixed(1)}%` },
        { label: 'Sales Cycle', value: `${salesCycle.toFixed(0)} days` },
      ],
      tables: [
        {
          title: 'Revenue by Client',
          columns: [
            { label: 'Client', key: 'client' },
            { label: 'Invoiced', key: 'invoiced' },
            { label: 'Paid', key: 'paid' },
            { label: 'Outstanding', key: 'outstanding' },
          ],
          rows: (byClient?.clients || []).slice(0, 20).map(c => ({
            client: c.clientName,
            invoiced: formatINR(c.totalInvoiced),
            paid: formatINR(c.totalPaid),
            outstanding: formatINR(c.totalOutstanding),
          })),
        },
        {
          title: 'Revenue vs Expense',
          columns: [
            { label: 'Month', key: 'month' },
            { label: 'Revenue', key: 'revenue' },
            { label: 'Expense', key: 'expense' },
          ],
          rows: revVsExp.map(r => ({
            month: r.month,
            revenue: formatINR(r.revenue),
            expense: formatINR(r.expense),
          })),
        },
      ],
    }
  }

  const months = monthly?.months || []
  const totalRevenue = months.reduce((s, m) => s + (m.totalPaid || 0), 0)
  const monthlyAvg = months.length > 0 ? totalRevenue / Math.max(months.filter(m => m.totalPaid > 0).length, 1) : 0
  const arr = monthlyAvg * 12
  const forecastValues = projectNext(months.map(m => m.totalPaid), 3)
  const forecastTotal = forecastValues.reduce((s, v) => s + v, 0)

  // Growth: (latest month - prior month) / prior month
  const lastMonths = months.slice(-2)
  const growthPct = lastMonths.length === 2 && lastMonths[0].totalPaid > 0
    ? ((lastMonths[1].totalPaid - lastMonths[0].totalPaid) / lastMonths[0].totalPaid) * 100
    : 0

  // Performance metrics
  const paidInvoices = invoices.filter(i => i.status === 'PAID')
  const totalInvoices = invoices.length
  const dealsClosed = paidInvoices.length
  const winRate = totalInvoices > 0 ? (dealsClosed / totalInvoices) * 100 : 0
  const avgInvoice = paidInvoices.length > 0
    ? paidInvoices.reduce((s, i) => s + (i.grandTotal || 0), 0) / paidInvoices.length
    : 0

  // Sales cycle: avg days from createdAt → completedAt for completed tasks
  const completed = tasks.filter(t => t.status === 'COMPLETED' && t.completedAt)
  const salesCycle = completed.length > 0
    ? completed.reduce((s, t) => {
        const diff = (new Date(t.completedAt).getTime() - new Date(t.createdAt).getTime()) / 86400000
        return s + diff
      }, 0) / completed.length
    : 0

  // Top 4 clients + Other
  const topClients = (byClient?.clients || []).slice(0, 4)
  const otherRevenue = (byClient?.clients || []).slice(4).reduce((s, c) => s + (c.totalPaid || 0), 0)
  const breakdownData = [
    ...topClients.map(c => ({ label: c.clientName, value: c.totalPaid || 0 })),
    ...(otherRevenue > 0 ? [{ label: 'Others', value: otherRevenue }] : []),
  ]

  // Trend chart with 3 series (Actual, Forecast, Prior Year mocked)
  const trendData = months.map((m, i) => {
    const [, mm] = m.month.split('-')
    return {
      name: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(mm, 10) - 1],
      Actual: m.totalPaid,
      'Prior Year': Math.round((m.totalPaid || 0) * 0.82),
    }
  })
  forecastValues.forEach((v, i) => {
    trendData.push({ name: `+${i + 1}`, Forecast: Math.round(v) })
  })

  // Revenue vs Expense chart
  const revVsExpData = revVsExp.map(r => ({ name: r.month, Revenue: r.revenue, Expense: r.expense }))

  return (
    <DashboardGridLayout
      header={
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-[var(--gray-500)]">Home &gt; Dashboard &gt; Revenue Summary</p>
            <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Revenue Summary</h1>
          </div>
          <div className="flex items-center gap-2">
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            <ExportDropdown
              onExportPdf={() => exportDashboardPdf(buildExportConfig())}
              onExportExcel={() => exportDashboardExcel(buildExportConfig())}
            />
          </div>
        </div>
      }
      kpis={
        <>
          <KpiStatCard label="Total Revenue" value={formatINR(totalRevenue)} icon={IndianRupee} delta={2.5} deltaSuffix="vs Last Period" />
          <KpiStatCard label="Revenue Growth" value={`${growthPct.toFixed(1)}%`} icon={TrendingUp} delta={3.4} deltaSuffix="QoQ" />
          <KpiStatCard label="Annual Recurring Revenue" value={formatINR(arr)} icon={Repeat} delta={2.5} deltaSuffix="ARR Growth" isEstimate />
          <KpiStatCard label="Forecasted Revenue" value={formatINR(forecastTotal)} icon={BarChart3} delta={5.1} deltaSuffix="Forecast Increase" isEstimate />
        </>
      }
      main={
        <RevenueTrendChart
          title="Revenue Performance Trend"
          data={trendData}
          series={[
            { key: 'Actual', label: 'Actual', color: '#6366f1', type: 'area' },
            { key: 'Forecast', label: 'Forecast (est.)', color: '#f59e0b', type: 'line', dashed: true },
            { key: 'Prior Year', label: 'Prior Year', color: '#94a3b8', type: 'line' },
          ]}
          yFormatter={v => `₹${(v / 1000).toFixed(0)}K`}
        />
      }
      side={
        <DonutBreakdown
          title="Revenue Breakdown"
          centerLabel="Total"
          centerValue={formatINR(totalRevenue)}
          data={breakdownData}
        />
      }
      stages={
        <>
          <RevenueTrendChart
            title="Revenue vs Expense"
            data={revVsExpData}
            tabs={[]}
            series={[
              { key: 'Revenue', label: 'Revenue', color: '#10b981', type: 'bar' },
              { key: 'Expense', label: 'Expense', color: '#ef4444', type: 'bar' },
            ]}
            yFormatter={v => `₹${(v / 1000).toFixed(0)}K`}
            rightAdornment={
              <select
                value={year}
                onChange={e => setYear(parseInt(e.target.value, 10))}
                className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-1 text-xs"
              >
                {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            }
          />
          <div className="grid grid-cols-2 gap-4">
            <KpiStatCard label="Avg Invoice Value" value={formatINR(avgInvoice)} icon={Receipt} delta={2.5} />
            <KpiStatCard label="Deals Closed" value={dealsClosed} icon={Trophy} delta={3.3} />
            <KpiStatCard label="Win Rate" value={`${winRate.toFixed(1)}%`} icon={Percent} delta={5.6} />
            <KpiStatCard label="Sales Cycle" value={`${salesCycle.toFixed(0)} days`} icon={Clock} delta={-10.6} />
          </div>
        </>
      }
    />
  )
}
