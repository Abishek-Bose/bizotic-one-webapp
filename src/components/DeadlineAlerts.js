'use client'

import { AlertTriangle, Clock } from 'lucide-react'

export default function DeadlineAlerts({ tasks }) {
  if (!tasks || tasks.length === 0) return null

  const now = new Date()
  const twoDaysLater = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)

  const overdue = tasks.filter(t =>
    t.status !== 'COMPLETED' && new Date(t.deadline) < now
  )

  const approaching = tasks.filter(t => {
    const deadline = new Date(t.deadline)
    return t.status !== 'COMPLETED' && deadline >= now && deadline <= twoDaysLater
  })

  if (overdue.length === 0 && approaching.length === 0) return null

  return (
    <div className="space-y-3">
      {/* Overdue */}
      {overdue.length > 0 && (
        <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-red-600" />
            <h3 className="text-sm font-bold text-red-700 dark:text-red-400">
              {overdue.length} Overdue Task{overdue.length > 1 ? 's' : ''}
            </h3>
          </div>
          <div className="space-y-2">
            {overdue.map(t => {
              const daysLate = Math.ceil((now - new Date(t.deadline)) / (1000 * 60 * 60 * 24))
              return (
                <div key={t.id} className="flex items-center justify-between rounded-lg bg-white/60 dark:bg-zinc-900/60 px-3 py-2">
                  <div>
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{t.client?.clientName}</span>
                    <span className="ml-1.5 rounded bg-red-100 dark:bg-red-900 px-1.5 py-0.5 text-xs font-mono text-red-700 dark:text-red-300">{t.client?.clientShortCode}</span>
                    <span className="ml-2 text-sm text-zinc-600 dark:text-zinc-400">— {t.category}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-medium ${
                      t.status === 'ASSIGNED' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' :
                      t.status === 'PROCESSING' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300' :
                      t.status === 'ON_HOLD' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300' :
                      'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                    }`}>{t.status}</span>
                    <span className="font-medium text-red-600 dark:text-red-400">{daysLate} day{daysLate > 1 ? 's' : ''} late</span>
                    {t.teamLeader && <span className="text-zinc-500 dark:text-zinc-400">Leader: {t.teamLeader.name}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Approaching Deadline */}
      {approaching.length > 0 && (
        <div className="rounded-xl border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-yellow-600" />
            <h3 className="text-sm font-bold text-yellow-700 dark:text-yellow-400">
              {approaching.length} Task{approaching.length > 1 ? 's' : ''} Due Within 2 Days
            </h3>
          </div>
          <div className="space-y-2">
            {approaching.map(t => {
              const hoursLeft = Math.ceil((new Date(t.deadline) - now) / (1000 * 60 * 60))
              const timeLabel = hoursLeft < 24 ? `${hoursLeft}h left` : `${Math.ceil(hoursLeft / 24)}d left`
              return (
                <div key={t.id} className="flex items-center justify-between rounded-lg bg-white/60 dark:bg-zinc-900/60 px-3 py-2">
                  <div>
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{t.client?.clientName}</span>
                    <span className="ml-1.5 rounded bg-yellow-100 dark:bg-yellow-900 px-1.5 py-0.5 text-xs font-mono text-yellow-700 dark:text-yellow-300">{t.client?.clientShortCode}</span>
                    <span className="ml-2 text-sm text-zinc-600 dark:text-zinc-400">— {t.category}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-medium ${
                      t.status === 'ASSIGNED' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' :
                      t.status === 'PROCESSING' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300' :
                      'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300'
                    }`}>{t.status}</span>
                    <span className="font-medium text-yellow-700 dark:text-yellow-400">{timeLabel}</span>
                    {t.teamLeader && <span className="text-zinc-500 dark:text-zinc-400">Leader: {t.teamLeader.name}</span>}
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
