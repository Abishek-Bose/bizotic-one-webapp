'use client'

import { useState, useEffect } from 'react'
import { LogIn, X, Clock } from 'lucide-react'

export default function AttendanceCheckIn() {
  const [status, setStatus] = useState(null) // null = loading, 'checked_in', 'needs_checkin', 'dismissed'
  const [checkInTime, setCheckInTime] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/attendance/status')
      .then(r => r.json())
      .then(data => {
        if (data.attendance?.checkIn) {
          setStatus('checked_in')
          setCheckInTime(new Date(data.attendance.checkIn))
        } else {
          setStatus('needs_checkin')
        }
      })
      .catch(() => setStatus('dismissed'))
  }, [])

  async function handleCheckIn() {
    setLoading(true)
    try {
      const res = await fetch('/api/attendance/check-in', { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        setStatus('checked_in')
        setCheckInTime(new Date(data.attendance.checkIn))
      }
    } catch { /* ignore */ }
    setLoading(false)
  }

  if (!status || status === 'dismissed') return null

  if (status === 'checked_in') {
    return null
  }

  return (
    <div className="mx-3 md:mx-4 lg:mx-6 mt-3">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 dark:bg-teal-900">
            <Clock size={18} className="text-teal-600 dark:text-teal-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-teal-900 dark:text-teal-100">Mark your attendance</p>
            <p className="text-xs text-teal-600 dark:text-teal-400">You haven&apos;t checked in today. Check in to record your attendance.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCheckIn}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50 transition-colors"
          >
            <LogIn size={15} />
            {loading ? 'Checking in...' : 'Check In'}
          </button>
          <button
            onClick={() => setStatus('dismissed')}
            className="rounded-lg p-1.5 text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900 hover:text-teal-600"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
