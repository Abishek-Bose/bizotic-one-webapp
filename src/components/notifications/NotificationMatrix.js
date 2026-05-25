'use client'

import { useEffect, useState } from 'react'
import { Mail, Bell, MessageCircle, RotateCcw } from 'lucide-react'

const COLS = [
  { key: 'inApp', label: 'In-app', icon: Bell },
  { key: 'email', label: 'Email', icon: Mail },
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
]

// Shared per-event × per-channel matrix. Used by the staff settings page,
// admin org-defaults page, and the client portal settings page.
//
// Props:
//   fetchUrl      GET endpoint returning { events: [{key, label, module, current, defaultChannels, isOverride?, isCustom?}] }
//   saveUrl       PUT endpoint accepting { eventType, email, whatsapp, inApp }
//   resetUrl?     DELETE endpoint with ?eventType= (self-service only) — clears a per-user override
//   audience      'staff' | 'client' — affects the WhatsApp column when disabled
//   audienceParam if set, appended as ?audience=<value> to fetchUrl + included on PUT body
//   masterOff     when true, disables the WhatsApp column entirely (legacy opt-out)
export default function NotificationMatrix({ fetchUrl, saveUrl, resetUrl, audience = 'staff', audienceParam, masterOff = false }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState('')

  async function load() {
    setLoading(true)
    try {
      const url = audienceParam ? `${fetchUrl}?audience=${audienceParam}` : fetchUrl
      const res = await fetch(url)
      const data = await res.json().catch(() => ({}))
      setEvents(data.events || [])
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [fetchUrl, audienceParam])

  async function toggle(eventType, channel, value) {
    const ev = events.find((e) => e.key === eventType)
    if (!ev) return
    const next = { ...ev.current, [channel]: value }
    setSaving(`${eventType}:${channel}`)
    try {
      await fetch(saveUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType, ...(audienceParam ? { audience: audienceParam } : {}), ...next }),
      })
      load()
    } finally {
      setSaving('')
    }
  }

  async function resetOne(eventType) {
    if (!resetUrl) return
    await fetch(`${resetUrl}?eventType=${encodeURIComponent(eventType)}`, { method: 'DELETE' }).catch(() => {})
    load()
  }

  if (loading) return <p className="text-sm text-[var(--gray-500)]">Loading…</p>
  if (events.length === 0) return <p className="text-sm text-[var(--gray-500)]">No events to configure.</p>

  // Group by module for the rendered sections.
  const byModule = events.reduce((acc, e) => { (acc[e.module] = acc[e.module] || []).push(e); return acc }, {})

  return (
    <div className="space-y-8">
      {Object.entries(byModule).map(([mod, list]) => (
        <section key={mod}>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--gray-500)]">{mod}</h3>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Event</th>
                  {COLS.map((c) => {
                    const Icon = c.icon
                    return (
                      <th key={c.key} className="px-4 py-3 text-center font-semibold text-[var(--gray-500)]">
                        <span className="inline-flex items-center gap-1.5"><Icon size={13} /> {c.label}</span>
                      </th>
                    )
                  })}
                  {resetUrl && <th className="px-4 py-3" />}
                </tr>
              </thead>
              <tbody>
                {list.map((e) => (
                  <tr key={e.key} className="table-row">
                    <td className="px-4 py-3">
                      <span className="font-medium text-[var(--foreground)]">{e.label}</span>
                      {e.isOverride && <span className="ml-2 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">Custom</span>}
                      {e.isCustom && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">Org default set</span>}
                    </td>
                    {COLS.map((c) => {
                      const checked = !!e.current?.[c.key]
                      const disabled = (c.key === 'whatsapp' && masterOff) || saving === `${e.key}:${c.key}`
                      return (
                        <td key={c.key} className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={checked && !(c.key === 'whatsapp' && masterOff)}
                            disabled={disabled}
                            onChange={(ev) => toggle(e.key, c.key, ev.target.checked)}
                            className="h-4 w-4 rounded border-[var(--card-border)] disabled:opacity-40"
                            aria-label={`${e.label} — ${c.label}`}
                          />
                        </td>
                      )
                    })}
                    {resetUrl && (
                      <td className="px-4 py-3 text-right">
                        {e.isOverride && (
                          <button
                            onClick={() => resetOne(e.key)}
                            title="Revert to org default"
                            className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--primary)]"
                          >
                            <RotateCcw size={13} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {audience === 'staff' && (
        <p className="text-xs text-[var(--gray-500)]">
          Channels not set per-event fall back to the organization default, then to the system default.
        </p>
      )}
    </div>
  )
}
