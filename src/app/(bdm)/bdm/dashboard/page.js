'use client'

import { useState, useEffect } from 'react'
import StatsCard from '@/components/StatsCard'
import RevenueChart from '@/components/RevenueChart'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import RecentActivity from '@/components/RecentActivity'
import { SkeletonCard, SkeletonChart } from '@/components/Skeleton'
import { Users, IndianRupee, Clock, ListTodo, CheckCircle2, Receipt, FileText, Wallet, AlertCircle, TrendingDown } from 'lucide-react'
import PageHeader from '@/components/PageHeader'

const STATUS_COLORS = {
  ASSIGNED: 'badge-info',
  PROCESSING: 'badge-warning',
  COMPLETED: 'badge-success',
  ON_HOLD: 'badge-secondary',
  REVISION: 'badge-danger',
}

const PROGRESS_COLORS = {
  COMPLETED: '#22c55e',
  PROCESSING: '#eab308',
  ASSIGNED: '#3b82f6',
  ON_HOLD: '#f97316',
  REVISION: '#ef4444',
}

export default function BdmDashboard() {
  const [stats, setStats] = useState(null)
  const [billingStats, setBillingStats] = useState({ invoiced: 0, collected: 0, outstanding: 0, overdue: 0 })
  const [tasks, setTasks] = useState([])
  const [weekly, setWeekly] = useState([])
  const [monthly, setMonthly] = useState([])
  const [clientRevenue, setClientRevenue] = useState([])
  const [recentTasks, setRecentTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        // Single unified call for stats/billing/tasks; the three revenue
        // endpoints stay separate (they're the chart data, smaller payloads,
        // and already aggregation-only). Was 7 fetches, now 4.
        const [statsRes, weeklyRes, monthlyRes, byClientRes] = await Promise.all([
          fetch('/api/dashboard/stats'),
          fetch('/api/revenue/weekly'),
          fetch('/api/revenue/monthly'),
          fetch('/api/revenue/by-client'),
        ])
        if (!statsRes.ok) return
        const data = await statsRes.json()
        const weeklyData = weeklyRes.ok ? await weeklyRes.json() : { weekly: [] }
        const monthlyData = monthlyRes.ok ? await monthlyRes.json() : { monthly: [] }
        const byClientData = byClientRes.ok ? await byClientRes.json() : { clients: [] }
        if (cancelled) return

        const allTasks = data.tasks || []
        setTasks(allTasks)
        setRecentTasks(allTasks.slice(0, 5))

        setStats({
          totalClients: data.counts?.totalClients || 0,
          totalRevenue: data.revenue?.total || 0,
          pendingAmount: data.revenue?.pendingAmount || 0,
          totalTasks: data.counts?.totalTasks || 0,
          assignedTasks: data.counts?.assignedTasks || 0,
          runningTasks: data.counts?.runningTasks || 0,
          completedTasks: data.counts?.completedTasks || 0,
          onHoldTasks: data.counts?.onHoldTasks || 0,
          revisionTasks: data.counts?.revisionTasks || 0,
          pendingBills: data.counts?.pendingBills || 0,
        })

        setBillingStats(data.billing || { invoiced: 0, collected: 0, outstanding: 0, overdue: 0 })
        setWeekly(weeklyData.weekly || [])
        setMonthly(monthlyData.monthly || [])

        setClientRevenue(
          (byClientData.clients || [])
            .filter(c => c.paidAmount > 0 || c.pendingAmount > 0)
            .map(c => ({
              name: c.clientShortCode || c.clientName,
              paid: c.paidAmount,
              pending: c.pendingAmount,
            }))
        )
      } catch {
        // silently fail
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-40 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SkeletonChart />
          <SkeletonChart />
        </div>
      </div>
    )
  }

  const totalTasks = stats?.totalTasks || 0
  const completionRate = totalTasks > 0 ? Math.round((stats.completedTasks / totalTasks) * 100) : 0

  const taskBreakdown = [
    { label: 'Completed', count: stats?.completedTasks || 0, color: PROGRESS_COLORS.COMPLETED },
    { label: 'In Progress', count: stats?.runningTasks || 0, color: PROGRESS_COLORS.PROCESSING },
    { label: 'Assigned', count: stats?.assignedTasks || 0, color: PROGRESS_COLORS.ASSIGNED },
    { label: 'On Hold', count: stats?.onHoldTasks || 0, color: PROGRESS_COLORS.ON_HOLD },
    { label: 'Revision', count: stats?.revisionTasks || 0, color: PROGRESS_COLORS.REVISION },
  ].filter(t => t.count > 0)

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Dashboard']} title="Dashboard" />

      {/* Key Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatsCard label="My Clients" value={stats?.totalClients || 0} icon={Users} iconBg="#2F80ED" subtitle="All time" href="/app/clients" />
        <StatsCard label="Total Revenue" value={`₹${(stats?.totalRevenue || 0).toLocaleString()}`} icon={IndianRupee} iconBg="#1ABE17" subtitle="All time" href="/bdm/billing" />
        <StatsCard label="Total Tasks" value={stats?.totalTasks || 0} icon={ListTodo} iconBg="#FFA201" subtitle="All time" href="/bdm/tasks" />
        <StatsCard label="Running Tasks" value={stats?.runningTasks || 0} icon={Clock} iconBg="#E41F07" subtitle="In progress" href="/bdm/tasks" />
        <StatsCard label="Completed" value={stats?.completedTasks || 0} icon={CheckCircle2} iconBg="#1ABE17" subtitle="Done" href="/bdm/tasks" />
        <StatsCard label="Pending Bills" value={stats?.pendingBills || 0} icon={Receipt} iconBg="#f9b801" subtitle="Unpaid" href="/bdm/billing" />
      </div>

      {/* Billing Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total Invoiced" value={`₹${billingStats.invoiced.toLocaleString()}`} icon={FileText} iconBg="#2F80ED" subtitle="This period" href="/bdm/billing" />
        <StatsCard label="Collected" value={`₹${billingStats.collected.toLocaleString()}`} icon={Wallet} iconBg="#1ABE17" subtitle="Payments received" href="/bdm/billing" />
        <StatsCard label="Outstanding" value={`₹${billingStats.outstanding.toLocaleString()}`} icon={AlertCircle} iconBg="#FFA201" subtitle="Pending collection" href="/bdm/billing" />
        <StatsCard label="Overdue" value={`₹${billingStats.overdue.toLocaleString()}`} icon={TrendingDown} iconBg="#EF1E1E" subtitle="Past due date" href="/bdm/billing" />
      </div>

      {/* Task Progress Overview */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-[var(--foreground)]">Task Progress</h3>
          <span className="text-2xl font-bold text-[var(--foreground)]">{completionRate}%</span>
        </div>
        {/* Progress bar */}
        <div className="h-3 w-full rounded-full bg-[var(--background)] overflow-hidden flex">
          {taskBreakdown.map((segment, i) => {
            const pct = totalTasks > 0 ? (segment.count / totalTasks) * 100 : 0
            if (pct === 0) return null
            return (
              <div
                key={i}
                className="h-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: segment.color }}
              />
            )
          })}
        </div>
        {/* Legend */}
        <div className="flex flex-wrap gap-4 mt-3">
          {taskBreakdown.map((segment, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: segment.color }} />
              <span className="text-xs text-[var(--gray-500)]">
                {segment.label} ({segment.count})
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Deadline Alerts */}
      <DeadlineAlerts tasks={tasks} />

      {/* Revenue Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RevenueChart data={weekly} dataKey="revenue" xKey="week" title="Weekly Revenue" />
        <RevenueChart data={monthly} dataKey="revenue" xKey="month" title="Monthly Revenue" />
      </div>

      {/* Client Revenue Breakdown */}
      {clientRevenue.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-medium text-[var(--foreground)] mb-4">Revenue by Client</h3>
          <div className="space-y-3">
            {clientRevenue.map((client, i) => {
              const total = client.paid + client.pending
              const paidPct = total > 0 ? (client.paid / total) * 100 : 0
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-[var(--foreground)]">{client.name}</span>
                    <span className="text-sm text-[var(--gray-500)]">
                      ₹{total.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--background)] overflow-hidden flex">
                    <div
                      className="h-full bg-green-500 transition-all duration-500"
                      style={{ width: `${paidPct}%` }}
                    />
                    <div
                      className="h-full bg-yellow-400 transition-all duration-500"
                      style={{ width: `${100 - paidPct}%` }}
                    />
                  </div>
                  <div className="flex gap-4 mt-1">
                    <span className="text-xs text-green-600 dark:text-green-400">Paid: ₹{client.paid.toLocaleString()}</span>
                    <span className="text-xs text-yellow-600 dark:text-yellow-400">Pending: ₹{client.pending.toLocaleString()}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Recent Tasks + Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent Tasks */}
        <div className="card p-5">
          <h3 className="text-sm font-medium text-[var(--foreground)] mb-4">Recent Tasks</h3>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-[var(--gray-500)]">No tasks yet</p>
          ) : (
            <div className="space-y-2">
              {recentTasks.map(t => (
                <div key={t.id} className="flex items-center justify-between rounded-lg bg-[var(--background)] px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--foreground)] truncate">
                      {t.client?.clientName} — {t.category}
                    </p>
                    <p className="text-xs text-[var(--gray-500)] mt-0.5">
                      Leader: {t.teamLeader?.name} · Due {new Date(t.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`ml-3 shrink-0 badge ${STATUS_COLORS[t.status]}`}>
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <RecentActivity />
      </div>
    </div>
  )
}
