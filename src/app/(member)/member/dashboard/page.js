'use client'

import { useState, useEffect } from 'react'
import StatsCard from '@/components/StatsCard'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import RecentActivity from '@/components/RecentActivity'
import Avatar from '@/components/Avatar'
import { SkeletonCard, SkeletonChart } from '@/components/Skeleton'
import { ListTodo, Clock, CheckCircle2, AlertTriangle, Pause, RotateCcw, FileUp } from 'lucide-react'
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

export default function MemberDashboard() {
  const [stats, setStats] = useState(null)
  const [tasks, setTasks] = useState([])
  const [recentTasks, setRecentTasks] = useState([])
  const [teamInfo, setTeamInfo] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        const [statsRes, meRes] = await Promise.all([
          fetch('/api/dashboard/stats'),
          fetch('/api/auth/me'),
        ])
        if (!statsRes.ok) return
        const data = await statsRes.json()
        const meData = meRes.ok ? await meRes.json() : { user: null }
        if (cancelled) return

        const allTasks = data.tasks || []
        setTasks(allTasks)
        setRecentTasks(allTasks.slice(0, 5))

        if (meData.user?.teamId) {
          const teamRes = await fetch(`/api/teams/${meData.user.teamId}/members`)
          if (teamRes.ok) {
            const teamData = await teamRes.json()
            if (!cancelled) setTeamInfo({
              members: teamData.members || [],
              teamName: teamData.team?.name || 'My Team',
            })
          }
        }

        setStats({
          totalTasks: data.counts?.totalTasks || 0,
          assignedTasks: data.counts?.assignedTasks || 0,
          processingTasks: data.counts?.processingTasks || 0,
          completedTasks: data.counts?.completedTasks || 0,
          onHoldTasks: data.counts?.onHoldTasks || 0,
          revisionTasks: data.counts?.revisionTasks || 0,
          overdueTasks: data.counts?.overdueTasks || 0,
          totalFiles: data.counts?.totalFiles || 0,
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
        <div className="h-6 w-48 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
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
    { label: 'In Progress', count: stats?.processingTasks || 0, color: PROGRESS_COLORS.PROCESSING },
    { label: 'Assigned', count: stats?.assignedTasks || 0, color: PROGRESS_COLORS.ASSIGNED },
    { label: 'On Hold', count: stats?.onHoldTasks || 0, color: PROGRESS_COLORS.ON_HOLD },
    { label: 'Revision', count: stats?.revisionTasks || 0, color: PROGRESS_COLORS.REVISION },
  ].filter(t => t.count > 0)

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Dashboard']} title="My Dashboard" />

      {/* Key Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatsCard label="Total Tasks" value={stats?.totalTasks || 0} icon={ListTodo} iconBg="#2F80ED" subtitle="All time" href="/member/tasks" />
        <StatsCard label="In Progress" value={stats?.processingTasks || 0} icon={Clock} iconBg="#FFA201" subtitle="Being worked on" href="/member/tasks" />
        <StatsCard label="Completed" value={stats?.completedTasks || 0} icon={CheckCircle2} iconBg="#1ABE17" subtitle="Done" href="/member/tasks" />
        <StatsCard label="Overdue" value={stats?.overdueTasks || 0} icon={AlertTriangle} iconBg="#EF1E1E" subtitle={stats?.overdueTasks > 0 ? 'Action needed' : 'On track'} href="/member/tasks" />
        <StatsCard label="On Hold" value={stats?.onHoldTasks || 0} icon={Pause} iconBg="#f9b801" subtitle="Paused" href="/member/tasks" />
        <StatsCard label="Files Uploaded" value={stats?.totalFiles || 0} icon={FileUp} iconBg="#800080" subtitle="All time" href="/member/tasks" />
      </div>

      {/* Task Progress Overview */}
      {totalTasks > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-[var(--foreground)]">My Progress</h3>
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
      )}

      {/* Deadline Alerts */}
      <DeadlineAlerts tasks={tasks} />

      {/* Recent Tasks + Team Info */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent Tasks */}
        <div className="card p-5">
          <h3 className="text-sm font-medium text-[var(--foreground)] mb-4">Recent Tasks</h3>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-[var(--gray-500)]">No tasks assigned yet</p>
          ) : (
            <div className="space-y-2">
              {recentTasks.map(t => {
                const isOverdue = new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
                return (
                  <div key={t.id} className="flex items-center justify-between rounded-lg bg-[var(--background)] px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--foreground)] truncate">
                        {t.client?.clientName} — {t.category}
                      </p>
                      <p className="text-xs text-[var(--gray-500)] mt-0.5">
                        Leader: {t.teamLeader?.name} · Due {new Date(t.deadline).toLocaleDateString()}
                        {isOverdue && <span className="ml-1 text-red-600 dark:text-red-400 font-medium">(overdue)</span>}
                      </p>
                    </div>
                    <span className={`ml-3 shrink-0 badge ${STATUS_COLORS[t.status]}`}>
                      {t.status}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Team Info */}
        <div className="card p-5">
          <h3 className="text-sm font-medium text-[var(--foreground)] mb-4">
            {teamInfo?.teamName || 'My Team'}
          </h3>
          {!teamInfo || teamInfo.members.length === 0 ? (
            <p className="text-sm text-[var(--gray-500)]">No team assigned</p>
          ) : (
            <div className="space-y-2">
              {teamInfo.members.map(m => (
                <div key={m.id} className="flex items-center gap-3 rounded-lg bg-[var(--background)] px-3 py-2.5">
                  <Avatar name={m.name} src={m.profilePicture} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">{m.name}</p>
                    <p className="text-xs text-[var(--gray-500)]">
                      {m.role === 'team_leader' ? 'Team Leader' : 'Member'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <RecentActivity />
    </div>
  )
}
