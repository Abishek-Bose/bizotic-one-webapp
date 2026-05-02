'use client'

import { useState, useEffect } from 'react'
import { SkeletonTableCard } from '@/components/Skeleton'
import { useUser } from '@/components/UserContext'
import { isAdmin } from '@/lib/roles'

const STATUS_BADGE = {
  ASSIGNED: { label: 'Assigned', cls: 'badge-info' },
  PROCESSING: { label: 'In Progress', cls: 'badge-warning' },
  COMPLETED: { label: 'Completed', cls: 'badge-success' },
  ON_HOLD: { label: 'On Hold', cls: 'badge-secondary' },
  REVISION: { label: 'Revision', cls: 'badge-danger' },
}

function tasksHrefForRole(user) {
  if (!user) return '/admin/tasks'
  if (isAdmin(user)) return '/admin/tasks'
  if (user.role === 'bdm') return '/bdm/tasks'
  if (user.role === 'team_leader') return '/leader/tasks'
  if (user.role === 'team_member') return '/member/tasks'
  return '/admin/tasks'
}

export default function RecentTasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const { user } = useUser()

  useEffect(() => {
    fetch('/api/tasks?limit=8')
      .then(r => r.json())
      .then(data => setTasks(data.tasks || []))
      .finally(() => setLoading(false))
  }, [])

  function formatDate(d) {
    if (!d) return '—'
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
  }

  return (
    <div className="card card-body">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Recent Tasks</h3>
        <a href={tasksHrefForRole(user)} className="text-xs font-medium" style={{ color: 'var(--primary)' }}>View All</a>
      </div>

      {loading ? (
        <SkeletonTableCard rows={5} cols={6} />
      ) : tasks.length === 0 ? (
        <p className="text-sm text-center py-6" style={{ color: 'var(--gray-500)' }}>No tasks yet</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="w-full" style={{ minWidth: 700 }}>
            <thead>
              <tr className="table-header">
                <th className="text-left text-xs font-semibold" style={{ padding: '10px 14px', color: 'var(--foreground)' }}>Client</th>
                <th className="text-left text-xs font-semibold" style={{ padding: '10px 14px', color: 'var(--foreground)' }}>Category</th>
                <th className="text-left text-xs font-semibold" style={{ padding: '10px 14px', color: 'var(--foreground)' }}>Assigned To</th>
                <th className="text-left text-xs font-semibold" style={{ padding: '10px 14px', color: 'var(--foreground)' }}>Deadline</th>
                <th className="text-left text-xs font-semibold" style={{ padding: '10px 14px', color: 'var(--foreground)' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(t => {
                const sb = STATUS_BADGE[t.status] || { label: t.status, cls: 'badge-info' }
                return (
                  <tr key={t.id} className="table-row">
                    <td className="text-sm" style={{ padding: '10px 14px', color: 'var(--foreground)' }}>
                      <div className="font-medium">{t.client?.clientName || '—'}</div>
                      <div className="text-[11px]" style={{ color: 'var(--gray-500)' }}>{t.client?.clientShortCode}</div>
                    </td>
                    <td className="text-sm" style={{ padding: '10px 14px', color: 'var(--gray-500)' }}>{t.category || '—'}</td>
                    <td className="text-sm" style={{ padding: '10px 14px', color: 'var(--gray-500)' }}>{t.teamLeader?.name || '—'}</td>
                    <td className="text-sm" style={{ padding: '10px 14px', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>{formatDate(t.deadline)}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span className={`badge text-[11px] ${sb.cls}`}>{sb.label}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
