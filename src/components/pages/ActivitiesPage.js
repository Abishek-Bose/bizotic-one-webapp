'use client'

import { useState, useEffect } from 'react'
import { History, Clock } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { SkeletonCard } from '@/components/Skeleton'

const ACTION_COLORS = {
  TASK_CREATED: { bg: 'rgba(37, 99, 235, 0.1)', fg: '#2563eb' },
  STATUS_CHANGED: { bg: 'rgba(234, 179, 8, 0.1)', fg: '#ca8a04' },
  FILE_UPLOADED: { bg: 'rgba(139, 92, 246, 0.1)', fg: '#7c3aed' },
  INVOICE_CREATED: { bg: 'rgba(34, 197, 94, 0.1)', fg: '#16a34a' },
  PAYMENT_UPDATED: { bg: 'rgba(16, 185, 129, 0.1)', fg: '#059669' },
}

const ACTION_LABELS = {
  TASK_CREATED: 'Task Created',
  STATUS_CHANGED: 'Status Changed',
  FILE_UPLOADED: 'File Uploaded',
  INVOICE_CREATED: 'Invoice Created',
  PAYMENT_UPDATED: 'Payment Updated',
}

function timeAgo(iso) {
  if (!iso) return ''
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return 'just now'
  const m = Math.floor(diff / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} hr ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/activity?limit=100')
      .then(r => r.json())
      .then(d => setActivities(d.activities || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-4">
      <PageHeader breadcrumb={['Home', 'Activities']} title="Activities" count={activities.length} />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : activities.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <History size={48} className="text-[var(--gray-300)] mb-3" />
          <p className="text-sm text-[var(--gray-500)]">No activities yet</p>
          <p className="text-xs text-[var(--gray-400)] mt-1">Activities will appear here as work happens</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {activities.map(a => {
              const color = ACTION_COLORS[a.action] || { bg: 'var(--background)', fg: 'var(--gray-500)' }
              return (
                <div key={a.id} className="flex gap-3 px-4 py-3" style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {a.user?.profilePicture ? (
                    <img src={a.user.profilePicture} alt={a.user.name} className="rounded-full object-cover shrink-0" style={{ width: 36, height: 36 }} />
                  ) : (
                    <div className="flex items-center justify-center rounded-full text-xs font-bold shrink-0" style={{ width: 36, height: 36, background: 'var(--background)', color: 'var(--gray-500)' }}>
                      {a.user?.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm" style={{ color: 'var(--foreground)' }}>
                          <span className="font-semibold">{a.user?.name || 'Someone'}</span>{' '}
                          <span style={{ color: 'var(--body-color)' }}>{a.details}</span>
                        </p>
                        {a.task?.client?.clientName && (
                          <p className="text-xs mt-0.5" style={{ color: 'var(--gray-500)' }}>
                            {a.task.client.clientName} — {a.task.category}
                          </p>
                        )}
                      </div>
                      <span
                        className="shrink-0 rounded px-2 py-0.5 text-[10px] font-medium"
                        style={{ background: color.bg, color: color.fg }}
                      >
                        {ACTION_LABELS[a.action] || a.action}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      <Clock size={11} style={{ color: 'var(--gray-400)' }} />
                      <span className="text-xs" style={{ color: 'var(--gray-400)' }}>
                        {timeAgo(a.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
