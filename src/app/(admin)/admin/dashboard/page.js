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
    async function fetchData() {
      try {
        const [clientsRes, tasksRes, billingRes, invoicesRes] = await Promise.all([
          fetch('/api/clients?limit=1000'),
          fetch('/api/tasks?limit=1000'),
          fetch('/api/billing?limit=1000'),
          fetch('/api/invoices?limit=500'),
        ])

        const clientsData = await clientsRes.json()
        const tasksData = await tasksRes.json()
        const billingData = await billingRes.json()
        const invoicesData = invoicesRes.ok ? await invoicesRes.json() : { invoices: [] }

        const clients = clientsData.clients || []
        const allTasks = tasksData.tasks || []
        const invoices = billingData.invoices || []
        const newInvoices = invoicesData.invoices || []

        setTasks(allTasks)
        const totalRevenue = invoices.filter(i => i.paymentStatus === 'PAID').reduce((sum, i) => sum + i.amount, 0)
        const pendingBills = invoices.filter(i => i.paymentStatus === 'PENDING').length

        const totalInvoiced = newInvoices.filter(i => i.status !== 'CANCELLED').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        const paidInvoices = newInvoices.filter(i => i.status === 'PAID').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        const overdueInvoices = newInvoices.filter(i => i.status === 'OVERDUE').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        setBillingStats({
          invoiced: totalInvoiced,
          collected: paidInvoices,
          outstanding: totalInvoiced - paidInvoices,
          overdue: overdueInvoices,
        })
        const runningTasks = allTasks.filter(t => t.status === 'PROCESSING').length
        const completedTasks = allTasks.filter(t => t.status === 'COMPLETED').length

        setStats({
          totalClients: clients.length,
          totalRevenue,
          totalTasks: allTasks.length,
          pendingBills,
          runningTasks,
          completedTasks,
        })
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
