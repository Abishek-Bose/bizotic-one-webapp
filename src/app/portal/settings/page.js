'use client'

import { useEffect, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import PortalNav from '@/components/portal/PortalNav'
import NotificationMatrix from '@/components/notifications/NotificationMatrix'

export default function PortalSettingsPage() {
  const [optedOut, setOptedOut] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/api/portal/notifications/preferences')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setOptedOut(d.whatsappOptedOut === true) })
      .catch(() => {})
  }, [])

  async function toggleWhatsApp(next) {
    setBusy(true)
    try {
      await fetch('/api/portal/notifications/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsappOptedOut: next }),
      })
      setOptedOut(next)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PortalNav />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Notification preferences</h1>
        <p className="mb-6 text-sm text-slate-500">
          Choose how you&apos;d like to receive each kind of notification. We&apos;ll always show in-portal updates regardless of these settings.
        </p>

        {/* Master WhatsApp switch — writes the legacy ClientCommsConsent column. */}
        <div className="mb-8 flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <MessageCircle size={16} className="text-emerald-600" /> WhatsApp messages
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {optedOut
                ? 'You’re currently opted out of all WhatsApp messages from your accountant.'
                : 'You may receive deadline reminders, payment nudges, and other updates by WhatsApp.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleWhatsApp(!optedOut)}
            disabled={busy}
            className={`relative mt-1 h-6 w-11 flex-none rounded-full transition-colors disabled:opacity-50 ${optedOut ? 'bg-slate-300' : 'bg-emerald-500'}`}
            aria-label="Toggle WhatsApp opt-out"
          >
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${optedOut ? 'left-0.5' : 'left-0.5 translate-x-5'}`} />
          </button>
        </div>

        <NotificationMatrix
          fetchUrl="/api/portal/notifications/preferences"
          saveUrl="/api/portal/notifications/preferences"
          audience="client"
          masterOff={optedOut}
        />
      </main>
    </>
  )
}
