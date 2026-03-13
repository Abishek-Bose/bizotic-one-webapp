'use client'

import { useState, useEffect } from 'react'
import { History } from 'lucide-react'

const ACTION_COLORS = {
  TASK_CREATED: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  STATUS_CHANGED: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  FILE_UPLOADED: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  INVOICE_CREATED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  PAYMENT_UPDATED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
}

const ACTION_LABELS = {
  TASK_CREATED: 'Created',
  STATUS_CHANGED: 'Status',
  FILE_UPLOADED: 'File',
  INVOICE_CREATED: 'Invoice',
  PAYMENT_UPDATED: 'Payment',
}

export default function ActivityLog({ taskId }) {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!taskId) return
    fetch(`/api/activity?taskId=${taskId}`)
      .then(res => res.json())
      .then(data => setActivities(data.activities || []))
      .finally(() => setLoading(false))
  }, [taskId])

  if (loading) return <p className="text-xs text-zinc-400 dark:text-zinc-500">Loading activity...</p>
  if (activities.length === 0) return <p className="text-xs text-zinc-400 dark:text-zinc-500">No activity yet</p>

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <History size={14} className="text-zinc-500 dark:text-zinc-400" />
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Activity Log</p>
      </div>
      <div className="space-y-1.5">
        {activities.map(a => (
          <div key={a.id} className="flex items-start gap-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 px-3 py-2">
            <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${ACTION_COLORS[a.action] || 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}>
              {ACTION_LABELS[a.action] || a.action}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-zinc-700 dark:text-zinc-300">{a.details}</p>
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500">
                {a.user?.name} — {new Date(a.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
