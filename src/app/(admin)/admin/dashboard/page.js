'use client'

import { useState, useEffect } from 'react'
import StatsCard from '@/components/StatsCard'
import RevenueChart from '@/components/RevenueChart'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import RecentActivity from '@/components/RecentActivity'
import { SkeletonCard, SkeletonChart } from '@/components/Skeleton'
import { Users, IndianRupee, ListTodo, Clock, CheckCircle2, Receipt, FileText, AlertCircle, Wallet, TrendingDown } from 'lucide-react'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [billingStats, setBillingStats] = useState({ invoiced: 0, collected: 0, outstanding: 0, overdue: 0 })
  const [tasks, setTasks] = useState([])
  const [weekly, setWeekly] = useState([])
  const [monthly, setMonthly] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [clientsRes, tasksRes, billingRes, weeklyRes, monthlyRes, invoicesRes] = await Promise.all([
          fetch('/api/clients?limit=1000'),
          fetch('/api/tasks?limit=1000'),
          fetch('/api/billing?limit=1000'),
          fetch('/api/revenue/weekly'),
          fetch('/api/revenue/monthly'),
          fetch('/api/invoices?limit=500'),
        ])

        const clientsData = await clientsRes.json()
        const tasksData = await tasksRes.json()
        const billingData = await billingRes.json()
        const weeklyData = await weeklyRes.json()
        const monthlyData = await monthlyRes.json()
        const invoicesData = invoicesRes.ok ? await invoicesRes.json() : { invoices: [] }

        const clients = clientsData.clients || []
        const tasks = tasksData.tasks || []
        const invoices = billingData.invoices || []
        const newInvoices = invoicesData.invoices || []

        setTasks(tasks)
        const totalRevenue = invoices.filter(i => i.paymentStatus === 'PAID').reduce((sum, i) => sum + i.amount, 0)
        const pendingBills = invoices.filter(i => i.paymentStatus === 'PENDING').length

        // Calculate billing stats from new Invoice model
        const totalInvoiced = newInvoices.filter(i => i.status !== 'CANCELLED').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        const paidInvoices = newInvoices.filter(i => i.status === 'PAID').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        const overdueInvoices = newInvoices.filter(i => i.status === 'OVERDUE').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
        setBillingStats({
          invoiced: totalInvoiced,
          collected: paidInvoices,
          outstanding: totalInvoiced - paidInvoices,
          overdue: overdueInvoices,
        })
        const runningTasks = tasks.filter(t => t.status === 'PROCESSING').length
        const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length

        setStats({
          totalClients: clients.length,
          totalRevenue,
          totalTasks: tasks.length,
          pendingBills,
          runningTasks,
          completedTasks,
        })

        setWeekly(weeklyData.weekly || [])
        setMonthly(monthlyData.monthly || [])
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
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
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
      <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatsCard label="Total Clients" value={stats?.totalClients || 0} icon={Users} iconBg="#2F80ED" subtitle="All time" />
        <StatsCard label="Total Revenue" value={`₹${(stats?.totalRevenue || 0).toLocaleString()}`} icon={IndianRupee} iconBg="#1ABE17" subtitle="All time" />
        <StatsCard label="Total Tasks" value={stats?.totalTasks || 0} icon={ListTodo} iconBg="#FFA201" subtitle="All time" />
        <StatsCard label="Running Tasks" value={stats?.runningTasks || 0} icon={Clock} iconBg="#E41F07" subtitle="In progress" />
        <StatsCard label="Completed Tasks" value={stats?.completedTasks || 0} icon={CheckCircle2} iconBg="#1ABE17" subtitle="Done" />
        <StatsCard label="Pending Bills" value={stats?.pendingBills || 0} icon={Receipt} iconBg="#f9b801" subtitle="Unpaid" />
      </div>

      {/* Billing Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total Invoiced" value={`₹${billingStats.invoiced.toLocaleString()}`} icon={FileText} iconBg="#2F80ED" subtitle="This period" />
        <StatsCard label="Collected" value={`₹${billingStats.collected.toLocaleString()}`} icon={Wallet} iconBg="#1ABE17" subtitle="Payments received" />
        <StatsCard label="Outstanding" value={`₹${billingStats.outstanding.toLocaleString()}`} icon={AlertCircle} iconBg="#FFA201" subtitle="Pending collection" />
        <StatsCard label="Overdue" value={`₹${billingStats.overdue.toLocaleString()}`} icon={TrendingDown} iconBg="#EF1E1E" subtitle="Past due date" />
      </div>

      <DeadlineAlerts tasks={tasks} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RevenueChart data={weekly} dataKey="revenue" xKey="week" title="Weekly Revenue" />
        <RevenueChart data={monthly} dataKey="revenue" xKey="month" title="Monthly Revenue" />
      </div>

      <RecentActivity />
    </div>
  )
}
