'use client'

import { useState, useEffect, useCallback } from 'react'
import { MessageSquare, Save, Megaphone, FileText } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Pagination from '@/components/Pagination'
import { useToast } from '@/components/Toast'
import BroadcastPanel from '@/components/whatsapp/BroadcastPanel'

// Sprint 4 PR 3: surface the existing /api/whatsapp/templates endpoint as
// an editable tab. Tokens are listed inline so users know which {name},
// {form}, {amount} etc. each template can substitute.
const TEMPLATE_FIELDS = [
  {
    key: 'gst_deadline',
    label: 'GST deadline reminder',
    description: 'Sent to a client a few days before their GST filing dueDate. Triggered by the daily WhatsApp cron when "GST deadline reminders" is on.',
    tokens: ['{name}', '{form}', '{period}', '{due}', '{firm}'],
  },
  {
    key: 'payment_due',
    label: 'Invoice payment nudge',
    description: 'Sent to a client when their invoice is overdue. Re-sent at most once per calendar month while the invoice stays unpaid. Triggered when "Payment / invoice nudges" is on.',
    tokens: ['{name}', '{invoice}', '{amount}', '{firm}'],
  },
]

const STATUS_BADGE = {
  sent: 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300',
  failed: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300',
  skipped_optout: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  skipped_no_number: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  queued: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium text-[var(--foreground)]">{label}</span>
        {hint && <span className="block text-xs text-[var(--gray-500)]">{hint}</span>}
      </span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 flex-none rounded-full transition-colors ${checked ? 'bg-[var(--primary)]' : 'bg-[var(--gray-300)]'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${checked ? 'left-0.5 translate-x-5' : 'left-0.5'}`} />
      </button>
    </label>
  )
}

export default function WhatsAppPage() {
  const [tab, setTab] = useState('settings')
  const [setting, setSetting] = useState(null)
  const [saving, setSaving] = useState(false)
  const [messages, setMessages] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  // Templates state — populated on-demand when the Templates tab opens.
  const [templates, setTemplates] = useState(null)
  const [templatesSaving, setTemplatesSaving] = useState(false)
  const toast = useToast()

  useEffect(() => {
    fetch('/api/whatsapp/settings').then(r => r.json()).then(d => setSetting(d.setting)).catch(() => {})
  }, [])

  const loadTemplates = useCallback(async () => {
    const res = await fetch('/api/whatsapp/templates')
    const data = await res.json().catch(() => ({}))
    setTemplates(data.templates || {})
  }, [])

  useEffect(() => { if (tab === 'templates' && !templates) loadTemplates() }, [tab, templates, loadTemplates])

  async function saveTemplates() {
    setTemplatesSaving(true)
    try {
      const res = await fetch('/api/whatsapp/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templates }),
      })
      if (res.ok) toast.success('Templates saved')
      else if (res.status === 403) toast.error('Only an admin can edit templates')
      else toast.error('Failed to save')
    } finally {
      setTemplatesSaving(false)
    }
  }

  function resetTemplate(key) {
    // Surface a UI-side default by clearing the field — the server falls back
    // to DEFAULT_TEMPLATES when a key is empty / missing.
    setTemplates((t) => ({ ...(t || {}), [key]: '' }))
  }

  const loadMessages = useCallback(async () => {
    const res = await fetch(`/api/whatsapp/messages?page=${page}&limit=50`)
    const data = await res.json().catch(() => ({}))
    setMessages(data.messages || [])
    setTotalPages(data.totalPages || 1)
  }, [page])

  useEffect(() => { if (tab === 'audit') loadMessages() }, [tab, loadMessages])

  async function saveSettings() {
    setSaving(true)
    try {
      const res = await fetch('/api/whatsapp/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(setting),
      })
      if (res.ok) toast.success('Settings saved')
      else if (res.status === 403) toast.error('Only an admin can change these settings')
      else toast.error('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Communications', 'WhatsApp']} title="WhatsApp">
        <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1">
          {[['settings', 'Settings', MessageSquare], ['templates', 'Templates', FileText], ['broadcast', 'Broadcast', Megaphone], ['audit', 'Audit log', null]].map(([k, label, Icon]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${tab === k ? 'bg-[var(--card-bg)] text-[var(--foreground)] shadow-sm' : 'text-[var(--gray-500)]'}`}
            >
              {Icon && <Icon size={14} />} {label}
            </button>
          ))}
        </div>
      </PageHeader>

      {tab === 'settings' && setting && (
        <div className="card max-w-2xl p-5">
          <p className="mb-2 text-sm text-[var(--gray-500)]">
            Automated WhatsApp messaging is <strong>off by default</strong>. Clients can opt out at any time, and
            every opted-out client is skipped. Messages are sent through your configured provider.
          </p>
          <div className="divide-y divide-[var(--card-border)]">
            <Toggle
              label="GST deadline reminders"
              hint="Remind clients of upcoming GST filing deadlines."
              checked={setting.remindersEnabled}
              onChange={(v) => setSetting(s => ({ ...s, remindersEnabled: v }))}
            />
            <Toggle
              label="Payment / invoice nudges"
              hint="Nudge clients about overdue invoices."
              checked={setting.paymentNudgesEnabled}
              onChange={(v) => setSetting(s => ({ ...s, paymentNudgesEnabled: v }))}
            />
            <Toggle
              label="Broadcasts"
              hint="Allow staff to send bounded broadcast campaigns."
              checked={setting.broadcastsEnabled}
              onChange={(v) => setSetting(s => ({ ...s, broadcastsEnabled: v }))}
            />
          </div>
          <div className="mt-4">
            <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Sender number (optional)</label>
            <input
              value={setting.senderNumber || ''}
              onChange={(e) => setSetting(s => ({ ...s, senderNumber: e.target.value }))}
              placeholder="e.g. 919876543210"
              className="form-input w-full max-w-xs"
            />
          </div>
          <button onClick={saveSettings} disabled={saving} className="btn btn-primary mt-5 flex items-center gap-2">
            <Save size={15} /> {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      )}

      {tab === 'templates' && (
        <div className="card max-w-3xl p-5 space-y-5">
          <p className="text-sm text-(--gray-500)">
            Customise the wording for each automated message. Use the tokens listed under
            each template — they're substituted at send time with the matching client and
            firm data. Leaving a template blank falls back to the built-in default.
          </p>

          {!templates ? (
            <p className="text-sm text-(--gray-500)">Loading…</p>
          ) : (
            <>
              {TEMPLATE_FIELDS.map((f) => (
                <div key={f.key} className="space-y-2">
                  <div>
                    <div className="flex items-baseline justify-between">
                      <label htmlFor={`tpl-${f.key}`} className="block text-sm font-medium text-foreground">
                        {f.label}
                      </label>
                      <button
                        type="button"
                        onClick={() => resetTemplate(f.key)}
                        className="text-xs text-(--gray-500) hover:underline"
                      >
                        Reset to default
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-(--gray-500)">{f.description}</p>
                  </div>
                  <textarea
                    id={`tpl-${f.key}`}
                    rows={4}
                    value={templates[f.key] ?? ''}
                    onChange={(e) => setTemplates((t) => ({ ...(t || {}), [f.key]: e.target.value }))}
                    placeholder="Leave blank to use the default copy"
                    className="form-input w-full font-mono text-sm"
                  />
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="text-(--gray-500)">Available tokens:</span>
                    {f.tokens.map((t) => (
                      <code
                        key={t}
                        className="rounded bg-background px-1.5 py-0.5 font-mono text-foreground"
                      >
                        {t}
                      </code>
                    ))}
                  </div>
                </div>
              ))}

              <button
                onClick={saveTemplates}
                disabled={templatesSaving}
                className="btn btn-primary flex items-center gap-2"
              >
                <Save size={15} /> {templatesSaving ? 'Saving…' : 'Save templates'}
              </button>
            </>
          )}
        </div>
      )}

      {tab === 'broadcast' && <BroadcastPanel enabled={setting?.broadcastsEnabled} />}

      {tab === 'audit' && (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-header">
                    <th className="px-4 py-3 text-left">Sent</th>
                    <th className="px-4 py-3 text-left">Client</th>
                    <th className="px-4 py-3 text-left">To</th>
                    <th className="px-4 py-3 text-left">Template</th>
                    <th className="px-4 py-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {messages.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">No messages logged yet.</td></tr>
                  ) : messages.map(m => (
                    <tr key={m.id} className="table-row">
                      <td className="px-4 py-3 text-[var(--gray-500)]">{new Date(m.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata' })}</td>
                      <td className="px-4 py-3 font-medium text-[var(--foreground)]">{m.client?.clientName || '—'}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--gray-500)]">{m.toNumber}</td>
                      <td className="px-4 py-3 text-[var(--gray-500)]">{m.template}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[m.status] || ''}`}>{m.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
