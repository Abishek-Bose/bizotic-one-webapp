'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Check, Loader2, ArrowLeft, Sparkles } from 'lucide-react'

// Subscription & upgrade page. Doubles as the expired-trial upgrade wall
// (reached via the proxy redirect) and in-app plan management. Standalone (not
// inside DashboardShell) so it stays reachable when the trial gate is active.
//
// Display-only plan matrix — mirrors PLAN_PRICING / PLAN_LIMITS in
// src/lib/plans.js (which is server-only and can't be imported here). The
// server checkout route validates the real plan/cycle.
const PLANS = [
  { code: 'BASIC', label: 'Basic', monthly: 299, annual: 2999, users: '1 user', highlight: false },
  { code: 'STANDARD', label: 'Standard', monthly: 599, annual: 5999, users: '5 users', highlight: false },
  { code: 'BUSINESS', label: 'Business', monthly: 1199, annual: 11999, users: '15 users', highlight: true },
  { code: 'ENTERPRISE', label: 'Enterprise', monthly: null, annual: null, users: 'Unlimited', highlight: false },
]

const PLAN_FEATURES = [
  'Unlimited clients & invoices',
  'GST filings, notices & taxpayer search',
  'Multi-firm GST invoicing & billing',
  'Tasks, deadlines & daily reports',
  'Attendance, leave & WFH',
  'Client portal & WhatsApp reminders',
]

const STATUS_LABEL = {
  TRIALING: 'Trial',
  ACTIVE: 'Active',
  PAST_DUE: 'Payment due',
  PAUSED: 'Paused',
  CANCELLED: 'Cancelled',
}

export default function BillingPage() {
  const [usage, setUsage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [cycle, setCycle] = useState('ANNUAL')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/billing/usage')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUsage(d))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function subscribe(code) {
    setError('')
    setBusy(code)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, cycle }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 403) { setError('Only the organization owner can manage billing. Please ask your owner to upgrade.'); return }
      if (res.status === 503) { setError('Billing isn’t configured yet. Please contact us to activate your subscription.'); return }
      if (!res.ok) { setError(data.error || 'Could not start checkout.'); return }
      if (data.shortUrl) { window.location.href = data.shortUrl; return }
      setError('Checkout started but no payment link was returned. Please contact support.')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setBusy('')
    }
  }

  const isActive = usage?.status === 'ACTIVE'

  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={20} className="text-[var(--primary)]" />
            <span className="text-lg font-bold text-[var(--foreground)]">Bizotic One — Plans</span>
          </div>
          {isActive && (
            <Link href="/app/clients" className="flex items-center gap-1.5 text-sm text-[var(--gray-500)] hover:text-[var(--foreground)]">
              <ArrowLeft size={15} /> Back to app
            </Link>
          )}
        </div>

        {/* Current status */}
        {!loading && usage && (
          <div className="mb-8 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
              <span><span className="text-[var(--gray-500)]">Current plan:</span> <strong className="text-[var(--foreground)]">{usage.plan}</strong></span>
              <span><span className="text-[var(--gray-500)]">Status:</span> <strong className="text-[var(--foreground)]">{STATUS_LABEL[usage.status] || usage.status}</strong></span>
              <span><span className="text-[var(--gray-500)]">Users:</span> <strong className="text-[var(--foreground)]">{usage.users.used}{usage.users.limit > 0 ? ` / ${usage.users.limit}` : ''}</strong></span>
            </div>
            {!isActive && (
              <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
                Your trial has ended or no active subscription is on file. Choose a plan below to continue using Bizotic One.
              </p>
            )}
          </div>
        )}

        {/* Cycle toggle */}
        <div className="mb-6 flex items-center justify-center gap-1 rounded-lg bg-[var(--card-bg)] p-1 w-fit mx-auto border border-[var(--card-border)]">
          {['MONTHLY', 'ANNUAL'].map((c) => (
            <button
              key={c}
              onClick={() => setCycle(c)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium ${cycle === c ? 'bg-[var(--primary)] text-white' : 'text-[var(--gray-500)]'}`}
            >
              {c === 'MONTHLY' ? 'Monthly' : 'Annual (2 months free)'}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">{error}</div>
        )}

        {/* Plan cards */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => {
            const price = cycle === 'ANNUAL' ? p.annual : p.monthly
            const isCurrent = usage?.plan === p.code && isActive
            return (
              <div
                key={p.code}
                className={`flex flex-col rounded-xl border bg-[var(--card-bg)] p-5 ${p.highlight ? 'border-[var(--primary)] shadow-md' : 'border-[var(--card-border)]'}`}
              >
                {p.highlight && <span className="mb-2 w-fit rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--primary)]">Recommended</span>}
                <h3 className="text-base font-bold text-[var(--foreground)]">{p.label}</h3>
                <p className="mt-1 text-xs text-[var(--gray-500)]">{p.users}</p>
                <div className="mt-3">
                  {price === null ? (
                    <span className="text-lg font-bold text-[var(--foreground)]">Contact us</span>
                  ) : (
                    <>
                      <span className="text-2xl font-bold text-[var(--foreground)]">₹{price.toLocaleString('en-IN')}</span>
                      <span className="text-xs text-[var(--gray-500)]">/{cycle === 'ANNUAL' ? 'yr' : 'mo'}</span>
                    </>
                  )}
                </div>
                <button
                  onClick={() => (p.code === 'ENTERPRISE' ? (window.location.href = '/contact') : subscribe(p.code))}
                  disabled={busy === p.code || isCurrent}
                  className={`mt-4 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 ${p.highlight ? 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]' : 'border border-[var(--card-border)] text-[var(--foreground)] hover:bg-[var(--primary-light)]'}`}
                >
                  {busy === p.code && <Loader2 size={14} className="animate-spin" />}
                  {isCurrent ? 'Current plan' : p.code === 'ENTERPRISE' ? 'Contact sales' : 'Choose plan'}
                </button>
              </div>
            )
          })}
        </div>

        {/* Shared features */}
        <div className="mt-8 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5">
          <h4 className="mb-3 text-sm font-bold text-[var(--foreground)]">Every plan includes</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {PLAN_FEATURES.map((f) => (
              <span key={f} className="flex items-center gap-2 text-sm text-[var(--gray-500)]">
                <Check size={14} className="text-[var(--primary)]" /> {f}
              </span>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--gray-500)]">
          Prices exclude GST. You can change or cancel your plan anytime.{' '}
          <button
            onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {}); window.location.href = '/login' }}
            className="underline"
          >
            Log out
          </button>
        </p>
      </div>
    </div>
  )
}
