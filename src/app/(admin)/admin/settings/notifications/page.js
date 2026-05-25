'use client'

import { useState } from 'react'
import { Mail, Bell, MessageCircle, Send } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import NotificationMatrix from '@/components/notifications/NotificationMatrix'
import { useToast } from '@/components/Toast'

// Admin: organization-default notification preferences (staff + client tabs)
// plus a "send a test" trigger per channel so SES / WhatsApp / Pusher config
// can be verified without firing real events.
export default function AdminNotificationDefaultsPage() {
  const [tab, setTab] = useState('staff')
  const [testing, setTesting] = useState('')
  const toast = useToast()

  async function test(channel) {
    setTesting(channel)
    try {
      const res = await fetch('/api/notifications/test-channel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) toast.success(`Test ${channel} sent${data.sentTo ? ` to ${data.sentTo}` : ''}`)
      else toast.error(data.error || data.reason || `Test ${channel} failed`)
    } finally {
      setTesting('')
    }
  }

  const TESTS = [
    { channel: 'inApp', label: 'Test in-app', icon: Bell },
    { channel: 'email', label: 'Test email', icon: Mail },
    { channel: 'whatsapp', label: 'Test WhatsApp', icon: MessageCircle },
  ]

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Settings', 'Notification defaults']} title="Organization notification defaults">
        <div className="flex flex-wrap items-center gap-2">
          {TESTS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.channel}
                onClick={() => test(t.channel)}
                disabled={testing === t.channel}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
              >
                <Icon size={14} /> <Send size={11} className="opacity-60" /> {testing === t.channel ? '…' : t.label}
              </button>
            )
          })}
        </div>
      </PageHeader>

      <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1 w-fit">
        {[['staff', 'Staff events'], ['client', 'Client events']].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium ${tab === k ? 'bg-[var(--card-bg)] text-[var(--foreground)] shadow-sm' : 'text-[var(--gray-500)]'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="text-sm text-[var(--gray-500)]">
        These defaults apply to recipients who haven&apos;t set their own per-event preferences. Individual users can override their own row.
      </p>

      <NotificationMatrix
        key={tab}
        fetchUrl="/api/notifications/preferences/org-defaults"
        saveUrl="/api/notifications/preferences/org-defaults"
        audience={tab}
        audienceParam={tab}
      />
    </div>
  )
}
