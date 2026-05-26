'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X, Sparkles, Users, FileCheck, Receipt } from 'lucide-react'

const STEPS = [
  {
    icon: Sparkles,
    title: "Welcome to Bizotic",
    body: "Your firm's workspace is ready. A short tour to point out the four things you'll use most. You can skip and come back later from the help menu.",
  },
  {
    icon: Users,
    title: 'Clients & contacts',
    body: 'Add every client once. Phone, GSTIN, addresses, documents, portal access — all in one record that the rest of the app reads from.',
  },
  {
    icon: FileCheck,
    title: 'GST filings & compliance',
    body: 'Track GSTR-1, GSTR-3B, notices, registrations and cancellations per client. Sync the live status straight from the GST portal when you connect a GSTIN.',
  },
  {
    icon: Receipt,
    title: 'Invoicing & billing',
    body: 'Generate branded PDF invoices, recurring schedules, payment receipts, and send WhatsApp due-date reminders. No e-invoice plumbing — built for below-threshold firms.',
  },
]

export default function WelcomeTour() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  // Avoid the tour showing on portal/login/admin pages while we're still
  // resolving whether the org has dismissed it. fetchedRef just means "we've
  // decided whether to show or not — render accordingly."
  const [resolved, setResolved] = useState(false)

  useEffect(() => {
    fetch('/api/onboarding/tour')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.show) setOpen(true)
      })
      .catch(() => {})
      .finally(() => setResolved(true))
  }, [])

  function dismiss() {
    setOpen(false)
    fetch('/api/onboarding/tour', { method: 'POST' }).catch(() => {})
  }

  if (!resolved || !open) return null

  const current = STEPS[step]
  const Icon = current.icon
  const isLast = step === STEPS.length - 1

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-tour-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-(--card-border) bg-(--card-bg) p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-(--primary-light) text-primary">
            <Icon size={22} />
          </span>
          <button
            type="button"
            onClick={dismiss}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-(--gray-500) transition-colors hover:bg-(--light-300) hover:text-foreground"
            aria-label="Close tour"
          >
            <X size={18} />
          </button>
        </div>

        <h2 id="welcome-tour-title" className="mb-2 text-xl font-semibold text-foreground">
          {current.title}
        </h2>
        <p className="mb-6 text-sm leading-relaxed text-(--body-color)">{current.body}</p>

        {/* Step indicator */}
        <div className="mb-5 flex justify-center gap-1.5">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                i === step ? 'w-6 bg-primary' : 'w-1.5 bg-(--gray-200)'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="flex cursor-pointer items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-(--body-color) transition-colors hover:bg-(--light-300) disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
            Back
          </button>

          <button
            type="button"
            onClick={dismiss}
            className="cursor-pointer text-sm text-(--gray-500) hover:underline"
          >
            Skip tour
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={dismiss}
              className="cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              Get started
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="flex cursor-pointer items-center gap-1 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              Next
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
