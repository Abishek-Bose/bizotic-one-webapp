'use client'

import { useState, useEffect } from 'react'
import StatsCard from '@/components/StatsCard'
import RevenueChart from '@/components/RevenueChart'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import RecentActivity from '@/components/RecentActivity'
import { SkeletonCard, SkeletonChart } from '@/components/Skeleton'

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
        <div className="h-6 w-40 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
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
      <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatsCard label="Total Clients" value={stats?.totalClients || 0} />
        <StatsCard
          label="Total Revenue"
          value={`₹${(stats?.totalRevenue || 0).toLocaleString()}`}
        />
        <StatsCard label="Total Tasks" value={stats?.totalTasks || 0} />
        <StatsCard label="Running Tasks" value={stats?.runningTasks || 0} />
        <StatsCard label="Completed Tasks" value={stats?.completedTasks || 0} />
        <StatsCard label="Pending Bills" value={stats?.pendingBills || 0} />
      </div>

      {/* Billing Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total Invoiced" value={`₹${billingStats.invoiced.toLocaleString()}`} />
        <StatsCard label="Collected" value={`₹${billingStats.collected.toLocaleString()}`} />
        <StatsCard label="Outstanding" value={`₹${billingStats.outstanding.toLocaleString()}`} />
        <StatsCard label="Overdue" value={`₹${billingStats.overdue.toLocaleString()}`} />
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
