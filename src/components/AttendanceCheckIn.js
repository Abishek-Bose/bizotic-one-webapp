'use client'

import { useState, useEffect } from 'react'
import { LogIn, LogOut, Clock, CheckCircle2 } from 'lucide-react'

function formatTime(dt) {
  if (!dt) return ''
  return new Date(dt).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata',
  })
}

function formatHours(h) {
  if (h == null) return ''
  const hrs = Math.floor(h)
  const mins = Math.round((h - hrs) * 60)
  if (hrs === 0) return `${mins}m`
  if (mins === 0) return `${hrs}h`
  return `${hrs}h ${mins}m`
}

export default function AttendanceCheckIn() {
  // status: null | 'needs_checkin' | 'checked_in' | 'checked_out' | 'dismissed'
  const [status, setStatus] = useState(null)
  const [checkInTime, setCheckInTime] = useState(null)
  const [checkOutTime, setCheckOutTime] = useState(null)
  const [totalHours, setTotalHours] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/attendance/status')
      .then(r => r.json())
      .then(data => {
        const a = data.attendance
        if (a?.checkOut) {
          setStatus('checked_out')
          setCheckInTime(new Date(a.checkIn))
          setCheckOutTime(new Date(a.checkOut))
          setTotalHours(a.totalHours ?? null)
        } else if (a?.checkIn) {
          setStatus('checked_in')
          setCheckInTime(new Date(a.checkIn))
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

  async function handleCheckOut() {
    if (!confirm('Check out now? You won\'t be able to log more hours for today.')) return
    setLoading(true)
    try {
      const res = await fetch('/api/attendance/check-out', { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        setStatus('checked_out')
        setCheckOutTime(new Date(data.attendance.checkOut))
        setTotalHours(data.attendance.totalHours ?? null)
      } else {
        alert(data.error || 'Could not check out')
      }
    } catch {
      alert('Network error — try again')
    }
    setLoading(false)
  }

  if (!status || status === 'dismissed') return null

  // ── Needs check-in ──
  if (status === 'needs_checkin') {
    return (
      <div className="mx-3 md:mx-5 lg:mx-6 mt-3">
        <div className="card flex items-center justify-between gap-3 px-4 py-3" style={{ borderLeftWidth: '3px', borderLeftColor: 'var(--info)' }}>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md" style={{ background: 'var(--info-light)' }}>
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

  // ── Checked in, waiting for checkout ──
  if (status === 'checked_in') {
    return (
      <div className="mx-3 md:mx-5 lg:mx-6 mt-3">
        <div className="card flex items-center justify-between gap-3 px-4 py-3" style={{ borderLeftWidth: '3px', borderLeftColor: 'var(--success)' }}>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md" style={{ background: 'var(--success-light)' }}>
              <CheckCircle2 size={18} style={{ color: 'var(--success)' }} />
            </div>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                You&apos;re checked in at {formatTime(checkInTime)}
              </p>
              <p className="text-xs" style={{ color: 'var(--gray-500)' }}>Remember to check out at the end of your day.</p>
            </div>
          </div>
          <button
            onClick={handleCheckOut}
            disabled={loading}
            className="btn btn-sm"
            style={{ background: 'var(--danger)', color: '#fff', border: '1px solid var(--danger)' }}
          >
            <LogOut size={15} />
            {loading ? 'Checking out...' : 'Check Out'}
          </button>
        </div>
      </div>
    )
  }

  // ── Checked out — show day summary ──
  if (status === 'checked_out') {
    return (
      <div className="mx-3 md:mx-5 lg:mx-6 mt-3">
        <div className="card flex items-center justify-between gap-3 px-4 py-3" style={{ borderLeftWidth: '3px', borderLeftColor: 'var(--gray-500)' }}>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md" style={{ background: 'var(--background)' }}>
              <Clock size={18} style={{ color: 'var(--gray-500)' }} />
            </div>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                Attendance marked for today
              </p>
              <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
                In {formatTime(checkInTime)} · Out {formatTime(checkOutTime)}
                {totalHours != null && ` · Worked ${formatHours(totalHours)}`}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}
