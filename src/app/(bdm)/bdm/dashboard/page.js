'use client'

import { useState, useEffect } from 'react'
import StatsCard from '@/components/StatsCard'
import RevenueChart from '@/components/RevenueChart'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import RecentActivity from '@/components/RecentActivity'
import { SkeletonCard, SkeletonChart } from '@/components/Skeleton'

const STATUS_COLORS = {
  ASSIGNED: 'bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  PROCESSING: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  COMPLETED: 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300',
  ON_HOLD: 'bg-orange-50 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  REVISION: 'bg-red-50 text-red-600 dark:bg-red-900 dark:text-red-300',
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
    async function fetchData() {
      try {
        const [clientsRes, tasksRes, billingRes, weeklyRes, monthlyRes, byClientRes, invoicesRes] = await Promise.all([
          fetch('/api/clients?limit=1000'),
          fetch('/api/tasks?limit=1000'),
          fetch('/api/billing?limit=1000'),
          fetch('/api/revenue/weekly'),
          fetch('/api/revenue/monthly'),
          fetch('/api/revenue/by-client'),
          fetch('/api/invoices?limit=500'),
        ])

        const clientsData = await clientsRes.json()
        const tasksData = await tasksRes.json()
        const billingData = await billingRes.json()
        const weeklyData = await weeklyRes.json()
        const monthlyData = await monthlyRes.json()
        const byClientData = await byClientRes.json()
        const invoicesData = invoicesRes.ok ? await invoicesRes.json() : { invoices: [] }

        const clients = clientsData.clients || []
        const allTasks = tasksData.tasks || []
        const invoices = billingData.invoices || []

        setTasks(allTasks)
        setRecentTasks(allTasks.slice(0, 5))

        const totalRevenue = invoices.filter(i => i.paymentStatus === 'PAID').reduce((sum, i) => sum + i.amount, 0)
        const pendingAmount = invoices.filter(i => i.paymentStatus === 'PENDING').reduce((sum, i) => sum + i.amount, 0)
        const pendingBills = invoices.filter(i => i.paymentStatus === 'PENDING').length
        const assignedTasks = allTasks.filter(t => t.status === 'ASSIGNED').length
        const runningTasks = allTasks.filter(t => t.status === 'PROCESSING').length
        const completedTasks = allTasks.filter(t => t.status === 'COMPLETED').length
        const onHoldTasks = allTasks.filter(t => t.status === 'ON_HOLD').length
        const revisionTasks = allTasks.filter(t => t.status === 'REVISION').length

        setStats({
          totalClients: clients.length,
          totalRevenue,
          pendingAmount,
          totalTasks: allTasks.length,
          assignedTasks,
          runningTasks,
          completedTasks,
          onHoldTasks,
          revisionTasks,
          pendingBills,
        })

        setWeekly(weeklyData.weekly || [])
        setMonthly(monthlyData.monthly || [])
        // Billing stats from new Invoice model
        const newInvoices = invoicesData.invoices || []
        const totalInvoiced = newInvoices.filter(i => i.status !== 'CANCELLED').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        const paidInvoices = newInvoices.filter(i => i.status === 'PAID').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        const overdueInvoices = newInvoices.filter(i => i.status === 'OVERDUE').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        setBillingStats({ invoiced: totalInvoiced, collected: paidInvoices, outstanding: totalInvoiced - paidInvoices, overdue: overdueInvoices })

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
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-40 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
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
      <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">BDM Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="My Clients" value={stats?.totalClients || 0} />
        <StatsCard
          label="Total Revenue"
          value={`₹${(stats?.totalRevenue || 0).toLocaleString()}`}
        />
        <StatsCard
          label="Pending Amount"
          value={`₹${(stats?.pendingAmount || 0).toLocaleString()}`}
          subtitle={`${stats?.pendingBills || 0} unpaid invoices`}
        />
        <StatsCard label="Total Tasks" value={stats?.totalTasks || 0} />
        <StatsCard label="Assigned" value={stats?.assignedTasks || 0} subtitle="Waiting to start" />
        <StatsCard label="In Progress" value={stats?.runningTasks || 0} subtitle="Being worked on" />
        <StatsCard label="Completed" value={stats?.completedTasks || 0} />
        <StatsCard label="Pending Bills" value={stats?.pendingBills || 0} />
      </div>

      {/* Billing Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total Invoiced" value={`₹${billingStats.invoiced.toLocaleString()}`} />
        <StatsCard label="Collected" value={`₹${billingStats.collected.toLocaleString()}`} />
        <StatsCard label="Outstanding" value={`₹${billingStats.outstanding.toLocaleString()}`} />
        <StatsCard label="Overdue" value={`₹${billingStats.overdue.toLocaleString()}`} />
      </div>

      {/* Task Progress Overview */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Task Progress</h3>
          <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{completionRate}%</span>
        </div>
        {/* Progress bar */}
        <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden flex">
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
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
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
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-4">Revenue by Client</h3>
          <div className="space-y-3">
            {clientRevenue.map((client, i) => {
              const total = client.paid + client.pending
              const paidPct = total > 0 ? (client.paid / total) * 100 : 0
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{client.name}</span>
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">
                      ₹{total.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden flex">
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
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-4">Recent Tasks</h3>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-zinc-400 dark:text-zinc-500">No tasks yet</p>
          ) : (
            <div className="space-y-2">
              {recentTasks.map(t => (
                <div key={t.id} className="flex items-center justify-between rounded-lg bg-zinc-50 dark:bg-zinc-800/50 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {t.client?.clientName} — {t.category}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Leader: {t.teamLeader?.name} · Due {new Date(t.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[t.status]}`}>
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
