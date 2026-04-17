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

  const STATUS_BADGE = {
    ASSIGNED: 'badge-info',
    PROCESSING: 'badge-warning',
    ON_HOLD: 'badge-secondary',
    REVISION: 'badge-danger',
  }

  return (
    <div className="space-y-3">
      {/* Overdue */}
      {overdue.length > 0 && (
        <div className="card p-4" style={{ borderColor: 'var(--danger)', borderLeftWidth: '3px' }}>
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} style={{ color: 'var(--danger)' }} />
            <h3 className="text-sm font-bold" style={{ color: 'var(--danger)' }}>
              {overdue.length} Overdue Task{overdue.length > 1 ? 's' : ''}
            </h3>
          </div>
          <div className="space-y-2">
            {overdue.map(t => {
              const daysLate = Math.ceil((now - new Date(t.deadline)) / (1000 * 60 * 60 * 24))
              return (
                <div key={t.id} className="flex items-center justify-between rounded-md px-3 py-2" style={{ background: 'var(--background)' }}>
                  <div>
                    <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>{t.client?.clientName}</span>
                    <span className="ml-1.5 badge badge-danger text-[10px]">{t.client?.clientShortCode}</span>
                    <span className="ml-2 text-sm" style={{ color: 'var(--gray-500)' }}>— {t.category}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className={`badge text-[11px] ${STATUS_BADGE[t.status] || 'badge-danger'}`}>{t.status}</span>
                    <span className="font-medium" style={{ color: 'var(--danger)' }}>{daysLate} day{daysLate > 1 ? 's' : ''} late</span>
                    {t.teamLeader && <span style={{ color: 'var(--gray-500)' }}>Leader: {t.teamLeader.name}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Approaching Deadline */}
      {approaching.length > 0 && (
        <div className="card p-4" style={{ borderColor: 'var(--warning)', borderLeftWidth: '3px' }}>
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} style={{ color: 'var(--warning)' }} />
            <h3 className="text-sm font-bold" style={{ color: 'var(--warning)' }}>
              {approaching.length} Task{approaching.length > 1 ? 's' : ''} Due Within 2 Days
            </h3>
          </div>
          <div className="space-y-2">
            {approaching.map(t => {
              const hoursLeft = Math.ceil((new Date(t.deadline) - now) / (1000 * 60 * 60))
              const timeLabel = hoursLeft < 24 ? `${hoursLeft}h left` : `${Math.ceil(hoursLeft / 24)}d left`
              return (
                <div key={t.id} className="flex items-center justify-between rounded-md px-3 py-2" style={{ background: 'var(--background)' }}>
                  <div>
                    <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>{t.client?.clientName}</span>
                    <span className="ml-1.5 badge badge-warning text-[10px]">{t.client?.clientShortCode}</span>
                    <span className="ml-2 text-sm" style={{ color: 'var(--gray-500)' }}>— {t.category}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className={`badge text-[11px] ${STATUS_BADGE[t.status] || 'badge-warning'}`}>{t.status}</span>
                    <span className="font-medium" style={{ color: 'var(--warning)' }}>{timeLabel}</span>
                    {t.teamLeader && <span style={{ color: 'var(--gray-500)' }}>Leader: {t.teamLeader.name}</span>}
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
