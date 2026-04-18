'use client'

import { useEffect, useRef } from 'react'
import { useToast } from '@/components/Toast'
import { playAlertSound, showBrowserNotification, requestNotificationPermission } from '@/lib/alertSound'

const POLL_INTERVAL_MS = 60_000 // 60s
const LATE_WINDOW_MS = 5 * 60_000 // tolerate firing up to 5 min late

export default function ReminderWatcher() {
  const toast = useToast()
  const timerRef = useRef(null)
  const notifiedRef = useRef(new Set()) // local cache to avoid double-fire within a session

  useEffect(() => {
    requestNotificationPermission()

    async function check() {
      try {
        // Only fetch events within ±1 day of now to keep payload small
        const from = new Date(Date.now() - 24 * 60 * 60_000).toISOString()
        const to = new Date(Date.now() + 24 * 60 * 60_000).toISOString()
        const res = await fetch(`/api/calendar-events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
        if (!res.ok) return
        const data = await res.json()
        const now = Date.now()

        for (const ev of data.events || []) {
          if (ev.notifiedAt) continue
          if (notifiedRef.current.has(ev.id)) continue
          const startMs = new Date(ev.startAt).getTime()
          const remindAtMs = startMs - (ev.reminderMinutes || 0) * 60_000
          // Fire when we're within [remindAt, remindAt + lateWindow]
          if (now >= remindAtMs && now <= remindAtMs + LATE_WINDOW_MS + (ev.reminderMinutes || 0) * 60_000) {
            // Mark locally first to prevent duplicate fires while the PUT is in flight
            notifiedRef.current.add(ev.id)
            const minsAway = Math.max(0, Math.round((startMs - now) / 60_000))
            const timeLabel = minsAway === 0 ? 'now' : `in ${minsAway} min`
            toast.warning(`Reminder: ${ev.title} — ${timeLabel}`)
            showBrowserNotification(ev.title, ev.description || `Starts at ${new Date(ev.startAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`, ev.id)
            playAlertSound()
            // Persist notified state so it doesn't fire on reload
            fetch(`/api/calendar-events/${ev.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ notifiedAt: new Date().toISOString() }),
            }).catch(() => {})
          }
        }
      } catch { /* ignore */ }
    }

    check()
    timerRef.current = setInterval(check, POLL_INTERVAL_MS)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [toast])

  return null
}
