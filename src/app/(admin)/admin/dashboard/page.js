'use client'

import { useState, useEffect } from 'react'
import StatsCard from '@/components/StatsCard'
import RevenueChart from '@/components/RevenueChart'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import RecentActivity from '@/components/RecentActivity'
import { SkeletonCard, SkeletonChart } from '@/components/Skeleton'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [tasks, setTasks] = useState([])
  const [weekly, setWeekly] = useState([])
  const [monthly, setMonthly] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [clientsRes, tasksRes, billingRes, weeklyRes, monthlyRes] = await Promise.all([
          fetch('/api/clients?limit=1000'),
          fetch('/api/tasks?limit=1000'),
          fetch('/api/billing?limit=1000'),
          fetch('/api/revenue/weekly'),
          fetch('/api/revenue/monthly'),
        ])

        const clientsData = await clientsRes.json()
        const tasksData = await tasksRes.json()
        const billingData = await billingRes.json()
        const weeklyData = await weeklyRes.json()
        const monthlyData = await monthlyRes.json()

        const clients = clientsData.clients || []
        const tasks = tasksData.tasks || []
        const invoices = billingData.invoices || []

        setTasks(tasks)
        const totalRevenue = invoices.filter(i => i.paymentStatus === 'PAID').reduce((sum, i) => sum + i.amount, 0)
        const pendingBills = invoices.filter(i => i.paymentStatus === 'PENDING').length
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

      <DeadlineAlerts tasks={tasks} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RevenueChart data={weekly} dataKey="revenue" xKey="week" title="Weekly Revenue" />
        <RevenueChart data={monthly} dataKey="revenue" xKey="month" title="Monthly Revenue" />
      </div>

      <RecentActivity />
    </div>
  )
}
