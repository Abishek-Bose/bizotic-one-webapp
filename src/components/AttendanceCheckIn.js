'use client'

import { useState, useEffect } from 'react'
import { LogIn, Clock } from 'lucide-react'

export default function AttendanceCheckIn() {
  const [status, setStatus] = useState(null)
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
        if (data.isAbsent) {
          alert('You checked in after 2:00 PM. As per policy, you have been marked ABSENT for today.')
        } else if (data.isLate) {
          alert('You checked in after 10:15 AM. You have been marked as LATE.')
        }
        setStatus('checked_in')
        setCheckInTime(new Date(data.attendance.checkIn))
      }
    } catch { /* ignore */ }
    setLoading(false)
  }

  if (!status || status === 'dismissed' || status === 'checked_in') return null

  return (
    <div className="mx-3 md:mx-5 lg:mx-6 mt-3">
      <div
        className="card flex items-center justify-between gap-3 px-4 py-3"
        style={{ borderLeftWidth: '3px', borderLeftColor: 'var(--info)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-md"
            style={{ background: 'var(--info-light)' }}
          >
            <Clock size={18} style={{ color: 'var(--info)' }} />
          </div>
          <div>
            <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>Mark your attendance</p>
            <p className="text-xs" style={{ color: 'var(--gray-500)' }}>You haven&apos;t checked in today.</p>
          </div>
        </div>
        <button
          onClick={handleCheckIn}
          disabled={loading}
          className={`btn btn-primary btn-sm ${loading ? '' : 'animate-attention-blink'}`}
        >
          <LogIn size={15} />
          {loading ? 'Checking in...' : 'Check In'}
        </button>
      </div>
    </div>
  )
}
