'use client'

import { useState, useEffect } from 'react'
import { IndianRupee, Users, Target, Percent, Phone, Mail, Video } from 'lucide-react'
import DashboardGridLayout from '@/components/dashboard/widgets/DashboardGridLayout'
import KpiStatCard from '@/components/dashboard/widgets/KpiStatCard'
import RevenueTrendChart from '@/components/dashboard/widgets/RevenueTrendChart'
import PipelineStagesChart from '@/components/dashboard/widgets/PipelineStagesChart'
import DataTableCard from '@/components/dashboard/widgets/DataTableCard'
import DateRangePicker from '@/components/dashboard/widgets/DateRangePicker'
import ExportDropdown from '@/components/dashboard/widgets/ExportDropdown'
import { exportDashboardPdf, exportDashboardExcel } from '@/lib/exportDashboard'

const TARGET_REVENUE = 5000000 // ₹50 Lakh — mocked target

const STATUS_LABELS = {
  ASSIGNED: 'Prospecting',
  PROCESSING: 'Qualification',
  ON_HOLD: 'Negotiation',
  REVISION: 'Proposal',
  COMPLETED: 'Closing',
}

function formatINR(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
}

function projectNext(values, count = 3) {
  if (values.length < 2) return []
  const last = values.slice(-6)
  const slope = (last[last.length - 1] - last[0]) / Math.max(last.length - 1, 1)
  return Array.from({ length: count }, (_, i) => Math.max(0, last[last.length - 1] + slope * (i + 1)))
}

export default function ExecutiveDashboardPage() {
  const [monthly, setMonthly] = useState(null)
  const [tasks, setTasks] = useState([])
  const [activities, setActivities] = useState([])
  const [clients, setClients] = useState([])
  const [expenses, setExpenses] = useState([])
  const [performance, setPerformance] = useState([])
  const [loading, setLoading] = useState(true)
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
        const [monthlyRes, tasksRes, activitiesRes, clientsRes, expensesRes, perfRes] = await Promise.all([
          fetch(`/api/revenue/monthly${sep}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/tasks?limit=200${sepAmp}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/activity?limit=500${sepAmp}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/clients?limit=500${sepAmp}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/expenses?limit=500${sepAmp}`).then(r => r.json()).catch(() => ({})),
          fetch(`/api/analytics/executive-performance?range=monthly${sepAmp}`).then(r => r.json()).catch(() => ({})),
        ])
        setMonthly(monthlyRes)
        setTasks(tasksRes.tasks || [])
        setActivities(activitiesRes.activities || activitiesRes.data || [])
        setClients(clientsRes.clients || [])
        setExpenses(expensesRes.expenses || [])
        setPerformance(perfRes.data || [])
      } catch {
        // ignore
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [dateRange])

  function buildExportConfig() {
    return {
      title: 'Executive Dashboard',
      subtitle: dateRange.from && dateRange.to ? `${dateRange.from} – ${dateRange.to}` : 'All time',
      kpis: [
        { label: 'Sales Revenue', value: formatINR(totalRevenue) },
        { label: 'New Clients', value: newClientsThis },
        { label: 'Target Achievement', value: `${targetPct.toFixed(1)}%` },
        { label: 'Profit %', value: `${profitPct.toFixed(1)}%` },
        { label: 'Calls', value: calls },
        { label: 'Emails', value: emails },
        { label: 'Meetings', value: meetings },
      ],
      tables: [
        {
          title: 'Executive Performance',
          columns: [
            { label: 'Executive', key: 'name' },
            { label: 'Deals Closed', key: 'closed' },
            { label: 'Revenue', key: 'revenue' },
            { label: 'Conversion %', key: 'conv' },
          ],
          rows: performance.map(p => ({
            name: p.user?.name || '',
            closed: p.tasksCompleted,
            revenue: formatINR(p.revenue),
            conv: `${p.conversionPct}%`,
          })),
        },
      ],
    }
  }

  // KPI calculations
  const months = monthly?.months || []
  const totalRevenue = months.reduce((s, m) => s + (m.totalPaid || 0), 0)

  const now = new Date()
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const newClientsThis = clients.filter(c => new Date(c.createdAt) >= thisMonth).length
  const newClientsLast = clients.filter(c => {
    const d = new Date(c.createdAt)
    return d >= lastMonth && d < thisMonth
  }).length
  const newClientsDelta = newClientsLast > 0 ? ((newClientsThis - newClientsLast) / newClientsLast) * 100 : 0

  const totalExpense = expenses.reduce((s, e) => s + (e.amount || 0), 0)
  const profit = totalRevenue - totalExpense
  const profitPct = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0

  const targetPct = (totalRevenue / TARGET_REVENUE) * 100

  // Activity buckets
  const calls = activities.filter(a => /CALL/i.test(a.action || '')).length
  const emails = activities.filter(a => /EMAIL/i.test(a.action || '')).length
  const meetings = activities.filter(a => /MEETING/i.test(a.action || '')).length

  // Pipeline funnel from task statuses
  const stageOrder = ['ASSIGNED', 'PROCESSING', 'REVISION', 'ON_HOLD', 'COMPLETED']
  const funnelStages = stageOrder.map(s => ({
    label: STATUS_LABELS[s],
    count: tasks.filter(t => t.status === s).length,
  }))

  // Forecast chart with projection
  const actualSeries = months.map(m => ({
    name: m.month.split('-')[1],
    Actual: m.totalPaid,
  }))
  const forecastValues = projectNext(months.map(m => m.totalPaid), 3)
  const forecastChart = [
    ...actualSeries,
    ...forecastValues.map((v, i) => ({
      name: `+${i + 1}`,
      Forecast: Math.round(v),
    })),
  ]

  return (
    <DashboardGridLayout
      header={
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-[var(--gray-500)]">Home &gt; Dashboard &gt; Executive Dashboard</p>
            <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Executive Dashboard</h1>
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
          <KpiStatCard label="Sales Revenue" value={formatINR(totalRevenue)} icon={IndianRupee} delta={12.0} deltaSuffix="YoY" />
          <KpiStatCard label="New Clients" value={newClientsThis} icon={Users} delta={Number(newClientsDelta.toFixed(1))} deltaSuffix="vs Last Month" />
          <KpiStatCard label="Target Achievement" value={`${targetPct.toFixed(1)}%`} icon={Target} delta={-1.2} deltaSuffix="vs Target" isEstimate />
          <KpiStatCard label="Profit" value={`${profitPct.toFixed(1)}%`} icon={Percent} delta={1.2} deltaSuffix="vs Last Year" />
        </>
      }
      main={
        <RevenueTrendChart
          title="Forecast Overview"
          data={forecastChart}
          series={[
            { key: 'Actual', label: 'Actual', color: '#6366f1', type: 'area' },
            { key: 'Forecast', label: 'Forecast (est.)', color: '#f59e0b', type: 'line', dashed: true },
          ]}
          yFormatter={v => `₹${(v / 1000).toFixed(0)}K`}
        />
      }
      side={
        <div className="space-y-4">
          <div className="card card-body">
            <h3 className="mb-3 text-sm font-bold text-[var(--foreground)]">Activity Count</h3>
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col items-center rounded-lg bg-[var(--background)] p-3">
                <Phone size={18} className="text-blue-500" />
                <p className="mt-2 text-lg font-bold text-[var(--foreground)]">{calls}</p>
                <p className="text-[10px] text-[var(--gray-500)]">Calls</p>
              </div>
              <div className="flex flex-col items-center rounded-lg bg-[var(--background)] p-3">
                <Mail size={18} className="text-purple-500" />
                <p className="mt-2 text-lg font-bold text-[var(--foreground)]">{emails}</p>
                <p className="text-[10px] text-[var(--gray-500)]">Emails</p>
              </div>
              <div className="flex flex-col items-center rounded-lg bg-[var(--background)] p-3">
                <Video size={18} className="text-green-500" />
                <p className="mt-2 text-lg font-bold text-[var(--foreground)]">{meetings}</p>
                <p className="text-[10px] text-[var(--gray-500)]">Meetings</p>
              </div>
            </div>
          </div>
          <PipelineStagesChart title="Pipeline" stages={funnelStages} variant="funnel" />
        </div>
      }
      table={
        <DataTableCard
          title="Executive Performance Overview"
          loading={loading}
          columns={[
            { key: 'name', label: 'Executive', render: r => r.user?.name || '—' },
            { key: 'tasksCompleted', label: 'Deals Closed', align: 'right' },
            { key: 'revenue', label: 'Revenue', align: 'right', render: r => formatINR(r.revenue) },
            { key: 'conversionPct', label: 'Conversion %', align: 'right', render: r => `${r.conversionPct}%` },
            {
              key: 'status',
              label: 'Status',
              render: r => (
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.conversionPct >= 50 ? 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400' : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400'}`}>
                  {r.conversionPct >= 50 ? 'On Track' : 'Below Target'}
                </span>
              ),
            },
          ]}
          rows={performance}
          emptyMessage="No team leader performance data available"
        />
      }
    />
  )
}
