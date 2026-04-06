'use client'

import { useState, useEffect } from 'react'
import { History } from 'lucide-react'

const ACTION_COLORS = {
  TASK_CREATED: 'badge-info',
  STATUS_CHANGED: 'badge-warning',
  FILE_UPLOADED: 'badge-secondary',
  INVOICE_CREATED: 'badge-success',
  PAYMENT_UPDATED: 'badge-primary',
}

const ACTION_LABELS = {
  TASK_CREATED: 'Created',
  STATUS_CHANGED: 'Status',
  FILE_UPLOADED: 'File',
  INVOICE_CREATED: 'Invoice',
  PAYMENT_UPDATED: 'Payment',
}

export default function RecentActivity() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/activity')
      .then(res => res.json())
      .then(data => setActivities(data.activities || []))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="card card-body">
      <div className="flex items-center gap-2 mb-4">
        <History size={16} style={{ color: 'var(--menu-text)' }} />
        <h3 className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>Recent Activity</h3>
      </div>

      {loading ? (
        <p className="text-sm" style={{ color: 'var(--gray-500)' }}>Loading...</p>
      ) : activities.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--gray-500)' }}>No activity yet</p>
      ) : (
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {activities.map(a => (
            <div
              key={a.id}
              className="flex items-start gap-3 rounded-md px-3 py-2.5"
              style={{ background: 'var(--background)' }}
            >
              <span className={`mt-0.5 shrink-0 badge text-[10px] ${ACTION_COLORS[a.action] || 'badge-info'}`}>
                {ACTION_LABELS[a.action] || a.action}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs" style={{ color: 'var(--foreground)' }}>{a.details}</p>
                <div className="mt-0.5 flex items-center gap-2 text-[10px]" style={{ color: 'var(--gray-500)' }}>
                  <span>{a.user?.name} ({a.user?.role})</span>
                  <span>—</span>
                  <span>{a.task?.client?.clientShortCode} / {a.task?.category}</span>
                  <span>—</span>
                  <span>{new Date(a.createdAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
