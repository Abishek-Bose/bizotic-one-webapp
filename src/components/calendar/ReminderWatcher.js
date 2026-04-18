'use client'

import { useEffect, useRef } from 'react'
import { useToast } from '@/components/Toast'

const POLL_INTERVAL_MS = 60_000 // 60s
const LATE_WINDOW_MS = 5 * 60_000 // tolerate firing up to 5 min late

// Generate a short beep via Web Audio API so we don't need a static MP3.
// Plays an alerting two-tone pattern.
function playAlertSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    const tones = [
      { freq: 880, start: now, dur: 0.18 },
      { freq: 660, start: now + 0.22, dur: 0.18 },
      { freq: 880, start: now + 0.44, dur: 0.25 },
    ]
    tones.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.25, start + 0.02)
      gain.gain.linearRampToValueAtTime(0, start + dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + dur + 0.05)
    })
    // Close context after sound finishes to free resources
    setTimeout(() => { try { ctx.close() } catch {} }, 1200)
  } catch { /* ignore */ }
}

function showBrowserNotification(event) {
  if (typeof Notification === 'undefined') return
  if (Notification.permission !== 'granted') return
  try {
    const body = event.description || `Starts at ${new Date(event.startAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
    new Notification(event.title, { body, tag: event.id })
  } catch { /* ignore */ }
}

export default function ReminderWatcher() {
  const toast = useToast()
  const timerRef = useRef(null)
  const notifiedRef = useRef(new Set()) // local cache to avoid double-fire within a session

  useEffect(() => {
    // Ask for notification permission once (best effort, no prompt if already decided)
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {})
    }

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
            showBrowserNotification(ev)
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
