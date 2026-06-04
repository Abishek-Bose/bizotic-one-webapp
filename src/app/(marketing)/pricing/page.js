'use client'

import { useState } from 'react'
import Link from 'next/link'
import { MacbookFrame } from '@/components/marketing/DeviceFrames'

// Mirrors src/lib/plans.js PLAN_PRICING / PLAN_LIMITS (amounts in rupees here).
const PLANS = [
  { code: 'BASIC', label: 'Basic', monthly: 299, annual: 2999, users: '1 user', workboards: '3 workboards', credits: '100 GST credits' },
  { code: 'STANDARD', label: 'Standard', monthly: 599, annual: 5999, users: '5 users', workboards: '15 workboards', credits: '1,000 GST credits' },
  { code: 'BUSINESS', label: 'Business', monthly: 1199, annual: 11999, users: '15 users', workboards: '30 workboards', credits: '5,000 GST credits', recommended: true },
  { code: 'ENTERPRISE', label: 'Enterprise', custom: true, users: 'Unlimited users', workboards: 'Unlimited workboards', credits: 'Unlimited GST credits' },
]

const FEATURES = [
  'Unlimited clients & invoices',
  'GST filings, notices & taxpayer search',
  'Multi-firm GST invoicing & billing',
  'Tasks, deadlines & daily reports',
  'Attendance, leave & WFH',
  'Role-based access & team chat',
  'DSC management',
  'Email & WhatsApp reminders',
]

export default function PricingPage() {
  const [annual, setAnnual] = useState(true)

  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900">Simple pricing for every firm</h1>
        <p className="mx-auto mt-3 max-w-2xl text-gray-600">
          Every plan includes every feature. You only scale up for more seats and GST credits.
        </p>

        <div className="mt-8 inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
          <button onClick={() => setAnnual(false)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium ${!annual ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}>
            Monthly
          </button>
          <button onClick={() => setAnnual(true)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium ${annual ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}>
            Annual <span className="text-green-600">·save ~17%</span>
          </button>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-4xl">
        <MacbookFrame
          src="/marketing-billing.png"
          alt="Plan management and billing inside Bizotic One"
        />
        <p className="mt-4 text-center text-sm text-gray-500">
          Switch plans, top up GST credits and manage invoices — right from inside the app.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-4">
        {PLANS.map((p) => (
          <div key={p.code}
            className={`relative rounded-2xl border bg-white p-6 ${p.recommended ? 'border-gray-900 shadow-lg ring-1 ring-gray-900' : 'border-gray-200'}`}>
            {p.recommended && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gray-900 px-3 py-1 text-xs font-semibold text-white">
                Most popular
              </span>
            )}
            <h3 className="text-lg font-semibold text-gray-900">{p.label}</h3>
            <div className="mt-3 h-14">
              {p.custom ? (
                <span className="text-2xl font-bold text-gray-900">Let&apos;s talk</span>
              ) : (
                <>
                  <span className="text-3xl font-bold text-gray-900">₹{annual ? p.annual.toLocaleString('en-IN') : p.monthly.toLocaleString('en-IN')}</span>
                  <span className="text-sm text-gray-500">/{annual ? 'year' : 'month'}</span>
                  <p className="text-xs text-gray-400">+ GST</p>
                </>
              )}
            </div>
            <ul className="mt-4 space-y-2 text-sm text-gray-600">
              <li>{p.users}</li>
              <li>{p.workboards}</li>
              <li>{p.credits}</li>
            </ul>
            <Link href={p.custom ? '/about' : '/signup'}
              className={`mt-6 block rounded-lg px-4 py-2.5 text-center text-sm font-semibold ${p.recommended ? 'bg-gray-900 text-white hover:bg-gray-800' : 'border border-gray-300 text-gray-800 hover:bg-gray-50'}`}>
              {p.custom ? 'Contact sales' : 'Start free trial'}
            </Link>
          </div>
        ))}
      </div>

      {/* Feature comparison */}
      <div className="mt-16">
        <h2 className="text-center text-2xl font-bold text-gray-900">Every plan includes</h2>
        <div className="mx-auto mt-6 grid max-w-3xl gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f} className="flex items-center gap-2 rounded-lg border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-700">
              <span className="text-green-600">✓</span> {f}
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-gray-500">
          Plans differ only by seats, workboards and GST notice-fetch credits.
        </p>
      </div>
    </main>
  )
}
