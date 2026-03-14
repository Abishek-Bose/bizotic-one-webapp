'use client'

import { useState, useEffect } from 'react'
import StatsCard from '@/components/StatsCard'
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

export default function LeaderDashboard() {
  const [stats, setStats] = useState(null)
  const [tasks, setTasks] = useState([])
  const [teamMembers, setTeamMembers] = useState([])
  const [recentTasks, setRecentTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [tasksRes, teamRes] = await Promise.all([
          fetch('/api/tasks?limit=1000'),
          fetch('/api/auth/me'),
        ])

        const tasksData = await tasksRes.json()
        const meData = await teamRes.json()

        const allTasks = tasksData.tasks || []
        setTasks(allTasks)
        setRecentTasks(allTasks.slice(0, 5))

        // Fetch team members if user has a team
        if (meData.user?.teamId) {
          const membersRes = await fetch(`/api/teams/${meData.user.teamId}/members`)
          const membersData = await membersRes.json()
          setTeamMembers(membersData.members || [])
        }

        const assignedTasks = allTasks.filter(t => t.status === 'ASSIGNED').length
        const runningTasks = allTasks.filter(t => t.status === 'PROCESSING').length
        const completedTasks = allTasks.filter(t => t.status === 'COMPLETED').length
        const onHoldTasks = allTasks.filter(t => t.status === 'ON_HOLD').length
        const revisionTasks = allTasks.filter(t => t.status === 'REVISION').length
        const overdueTasks = allTasks.filter(t =>
          new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
        ).length

        setStats({
          totalTasks: allTasks.length,
          assignedTasks,
          runningTasks,
          completedTasks,
          onHoldTasks,
          revisionTasks,
          overdueTasks,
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
        <div className="h-6 w-48 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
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
      <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Team Leader Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Total Tasks" value={stats?.totalTasks || 0} />
        <StatsCard label="Assigned" value={stats?.assignedTasks || 0} subtitle="Waiting to start" />
        <StatsCard label="In Progress" value={stats?.runningTasks || 0} subtitle="Being worked on" />
        <StatsCard label="Completed" value={stats?.completedTasks || 0} />
        <StatsCard label="On Hold" value={stats?.onHoldTasks || 0} />
        <StatsCard label="In Revision" value={stats?.revisionTasks || 0} />
        <StatsCard
          label="Overdue"
          value={stats?.overdueTasks || 0}
          subtitle={stats?.overdueTasks > 0 ? 'Need attention' : 'All on track'}
        />
        <StatsCard label="Team Members" value={teamMembers.length} />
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

      {/* Team Members + Recent Tasks */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Team Members */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-4">Team Members</h3>
          {teamMembers.length === 0 ? (
            <p className="text-sm text-zinc-400 dark:text-zinc-500">No team members found</p>
          ) : (
            <div className="space-y-2">
              {teamMembers.map(m => (
                <div key={m.id} className="flex items-center justify-between rounded-lg bg-zinc-50 dark:bg-zinc-800/50 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                      {m.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{m.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{m.email}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    m.isActive !== false
                      ? 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300'
                      : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                  }`}>
                    {m.isActive !== false ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Tasks */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-4">Recent Tasks</h3>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-zinc-400 dark:text-zinc-500">No tasks yet</p>
          ) : (
            <div className="space-y-2">
              {recentTasks.map(t => {
                const isOverdue = new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
                return (
                  <div key={t.id} className="flex items-center justify-between rounded-lg bg-zinc-50 dark:bg-zinc-800/50 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {t.client?.clientName} — {t.category}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Due {new Date(t.deadline).toLocaleDateString()}
                        {isOverdue && <span className="ml-1 text-red-600 dark:text-red-400 font-medium">(overdue)</span>}
                      </p>
                    </div>
                    <span className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[t.status]}`}>
                      {t.status}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <RecentActivity />
    </div>
  )
}
