'use client'

import { useState, useEffect } from 'react'
import { Megaphone, Send, AlertTriangle } from 'lucide-react'
import { useToast } from '@/components/Toast'

// Bounded broadcast composer. Pick a segment, preview, send. Opt-out clients are
// excluded server-side; this UI surfaces that and requires explicit confirmation.
export default function BroadcastPanel({ enabled }) {
  const [message, setMessage] = useState('')
  const [segment, setSegment] = useState('all')
  const [bdmId, setBdmId] = useState('')
  const [bdms, setBdms] = useState([])
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)
  const toast = useToast()

  useEffect(() => {
    fetch('/api/users?role=bdm')
      .then(r => (r.ok ? r.json() : { users: [] }))
      .then(d => setBdms(d.users || []))
      .catch(() => {})
  }, [])

  if (!enabled) {
    return (
      <div className="card max-w-2xl p-5 text-sm text-[var(--gray-500)]">
        Broadcasts are disabled. Enable them under <strong>Settings</strong> first.
      </div>
    )
  }

  async function send() {
    if (!message.trim()) return
    if (!confirm('Send this broadcast? Opted-out clients are automatically excluded.')) return
    setSending(true)
    setResult(null)
    try {
      const body = { message }
      if (segment === 'bdm' && bdmId) body.bdmId = bdmId
      const res = await fetch('/api/whatsapp/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setResult(data)
        toast.success(`Broadcast complete: ${data.sent} sent, ${data.skipped} skipped, ${data.failed} failed`)
      } else {
        toast.error(data.error || 'Broadcast failed')
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="card max-w-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <Megaphone size={18} className="text-[var(--primary)]" />
        <h2 className="text-base font-bold text-[var(--foreground)]">New broadcast</h2>
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Segment</label>
        <div className="flex flex-wrap gap-3 text-sm">
          <label className="flex items-center gap-1.5">
            <input type="radio" checked={segment === 'all'} onChange={() => setSegment('all')} /> All clients
          </label>
          <label className="flex items-center gap-1.5">
            <input type="radio" checked={segment === 'bdm'} onChange={() => setSegment('bdm')} /> By BDM
          </label>
          {segment === 'bdm' && (
            <select value={bdmId} onChange={e => setBdmId(e.target.value)} className="form-input w-48">
              <option value="">Select BDM…</option>
              {bdms.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
        </div>
      </div>

      <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Message</label>
      <textarea
        value={message}
        onChange={e => setMessage(e.target.value)}
        rows={5}
        placeholder="Use {name} to personalise. e.g. Hi {name}, our office will be closed on…"
        className="form-input mb-2 w-full text-sm"
      />
      <p className="mb-3 text-xs text-[var(--gray-500)]">{`{name}`} is replaced with each client’s name. Recipients without a phone number, and clients who have opted out, are skipped automatically.</p>

      <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
        <AlertTriangle size={14} className="mt-0.5 flex-none" />
        <span>Only message clients who expect to hear from you. Include opt-out guidance where appropriate to stay within WhatsApp/DLT policy.</span>
      </div>

      <button onClick={send} disabled={sending || !message.trim() || (segment === 'bdm' && !bdmId)} className="btn btn-primary flex items-center gap-2">
        <Send size={15} /> {sending ? 'Sending…' : 'Send broadcast'}
      </button>

      {result && (
        <div className="mt-4 rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-3 text-sm">
          <span className="font-medium text-[var(--foreground)]">Results:</span>{' '}
          <span className="text-[var(--gray-500)]">{result.total} targeted · {result.sent} sent · {result.skipped} skipped · {result.failed} failed</span>
        </div>
      )}
    </div>
  )
}
