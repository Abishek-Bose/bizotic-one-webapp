'use client'

import { useEffect, useState } from 'react'
import { Home, UserCircle } from 'lucide-react'

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
}

export default function WfhTodayList() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/wfh-requests/today')
      .then(r => r.json())
      .then(d => setRequests(d.requests || []))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="p-4 text-sm text-[var(--gray-500)]">Loading…</div>
  }

  if (requests.length === 0) {
    return (
      <div className="card p-8 text-center">
        <Home size={28} className="mx-auto mb-2 text-[var(--gray-500)]" />
        <p className="text-sm text-[var(--gray-500)]">No one is working from home today.</p>
      </div>
    )
  }

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-[var(--card-border)] px-5 py-3">
        <h2 className="text-sm font-semibold text-[var(--foreground)]">
          {requests.length} {requests.length === 1 ? 'employee is' : 'employees are'} working from home today
        </h2>
      </div>
      <ul className="divide-y divide-[var(--card-border)]">
        {requests.map(r => (
          <li key={r.id} className="flex items-center gap-4 px-5 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--primary-light)] text-[var(--primary)]">
              <UserCircle size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-[var(--foreground)] truncate">{r.user?.name || '—'}</div>
              <div className="text-xs text-[var(--gray-500)] truncate">
                {r.user?.designation || r.user?.role}
                {r.user?.employeeId && <span> · {r.user.employeeId}</span>}
              </div>
            </div>
            <div className="text-right text-xs text-[var(--gray-500)]">
              <div>{formatDate(r.startDate)} → {formatDate(r.endDate)}</div>
              <div className="mt-0.5 italic max-w-[240px] truncate" title={r.reason}>{r.reason}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
