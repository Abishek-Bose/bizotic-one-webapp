'use client'

import { useState, useEffect } from 'react'
import StatsCard from '@/components/StatsCard'
import RevenueAnalytics from '@/components/dashboard/RevenueAnalytics'
import TopClients from '@/components/dashboard/TopClients'
import TaskPipeline from '@/components/dashboard/TaskPipeline'
import TasksOverview from '@/components/dashboard/TasksOverview'
import RecentTasks from '@/components/dashboard/RecentTasks'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import RecentActivity from '@/components/RecentActivity'
import { SkeletonCard, SkeletonChart } from '@/components/Skeleton'
import { Users, IndianRupee, ListTodo, Clock, CheckCircle2, Receipt, FileText, AlertCircle, Wallet, TrendingDown } from 'lucide-react'
import PageHeader from '@/components/PageHeader'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [billingStats, setBillingStats] = useState({ invoiced: 0, collected: 0, outstanding: 0, overdue: 0 })
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        // Single unified call — all aggregates run server-side. Was 4
        // separate large fetches (clients/tasks/billing/invoices each
        // limit=1000) that filtered/reduced in the browser; now the only
        // big payload over the wire is the tasks list itself.
        const res = await fetch('/api/dashboard/stats')
        if (!res.ok) return
        const data = await res.json()
        if (cancelled) return
        setTasks(data.tasks || [])
        setBillingStats(data.billing || { invoiced: 0, collected: 0, outstanding: 0, overdue: 0 })
        setStats({
          totalClients: data.counts?.totalClients || 0,
          totalRevenue: data.revenue?.total || 0,
          totalTasks: data.counts?.totalTasks || 0,
          pendingBills: data.counts?.pendingBills || 0,
          runningTasks: data.counts?.runningTasks || 0,
          completedTasks: data.counts?.completedTasks || 0,
        })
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
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SkeletonChart />
          <SkeletonChart />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Dashboard']} title="Dashboard" />

      {/* Key Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatsCard label="Total Clients" value={stats?.totalClients || 0} icon={Users} iconBg="#2F80ED" subtitle="All time" href="/admin/clients" />
        <StatsCard label="Total Revenue" value={`₹${(stats?.totalRevenue || 0).toLocaleString()}`} icon={IndianRupee} iconBg="#1ABE17" subtitle="All time" href="/admin/billing" />
        <StatsCard label="Total Tasks" value={stats?.totalTasks || 0} icon={ListTodo} iconBg="#FFA201" subtitle="All time" href="/admin/tasks" />
        <StatsCard label="Running Tasks" value={stats?.runningTasks || 0} icon={Clock} iconBg="#E41F07" subtitle="In progress" href="/admin/tasks" />
        <StatsCard label="Completed Tasks" value={stats?.completedTasks || 0} icon={CheckCircle2} iconBg="#1ABE17" subtitle="Done" href="/admin/tasks" />
        <StatsCard label="Pending Bills" value={stats?.pendingBills || 0} icon={Receipt} iconBg="#f9b801" subtitle="Unpaid" href="/admin/billing" />
      </div>

      {/* Billing Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total Invoiced" value={`₹${billingStats.invoiced.toLocaleString()}`} icon={FileText} iconBg="#2F80ED" subtitle="This period" href="/admin/billing" />
        <StatsCard label="Collected" value={`₹${billingStats.collected.toLocaleString()}`} icon={Wallet} iconBg="#1ABE17" subtitle="Payments received" href="/admin/billing" />
        <StatsCard label="Outstanding" value={`₹${billingStats.outstanding.toLocaleString()}`} icon={AlertCircle} iconBg="#FFA201" subtitle="Pending collection" href="/admin/billing" />
        <StatsCard label="Overdue" value={`₹${billingStats.overdue.toLocaleString()}`} icon={TrendingDown} iconBg="#EF1E1E" subtitle="Past due date" href="/admin/billing" />
      </div>

      {/* Deadline Alerts */}
      <DeadlineAlerts tasks={tasks} />

      {/* Revenue Analytics + Top Clients */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RevenueAnalytics />
        </div>
        <TopClients />
      </div>

      {/* Task Pipeline + Tasks Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TaskPipeline tasks={tasks} />
        <TasksOverview tasks={tasks} />
      </div>

      {/* Recent Tasks Table */}
      <RecentTasks />

      {/* Recent Activity */}
      <RecentActivity />
    </div>
  )
}
