'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'

// Minimal local icon set (kept independent of ui.js to avoid a client/server
// import cycle, since ui.js imports BookDemoButton from this module).
const ICON_PATHS = {
  briefcase: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  book: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
  grid: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z',
  user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  phone: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z',
}

function Icon({ name, small = false }) {
  const d = ICON_PATHS[name] || ICON_PATHS.grid
  const size = small ? 'h-5 w-5' : 'h-6 w-6'
  return (
    <svg className={size} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      {d.split(' M').map((seg, i) => (
        <path key={i} d={i === 0 ? seg : 'M' + seg} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      ))}
    </svg>
  )
}

const BookDemoContext = createContext(null)

export function useBookDemo() {
  const ctx = useContext(BookDemoContext)
  if (!ctx) throw new Error('useBookDemo must be used within <BookDemoProvider>')
  return ctx
}

// A button that opens the global Book Demo modal. Drop-in replacement for the
// old <Link href="/contact">Book a demo</Link> CTAs.
export function BookDemoButton({ className = '', children = 'Book a demo' }) {
  const { openDemo } = useBookDemo()
  return (
    <button type="button" onClick={openDemo} className={className}>
      {children}
    </button>
  )
}

export function BookDemoProvider({ children }) {
  const [open, setOpen] = useState(false)
  const openDemo = useCallback(() => setOpen(true), [])
  const closeDemo = useCallback(() => setOpen(false), [])
  return (
    <BookDemoContext.Provider value={{ open, openDemo, closeDemo }}>
      {children}
      <BookDemoModal open={open} onClose={closeDemo} />
    </BookDemoContext.Provider>
  )
}

const COUNTRY_CODES = ['+91', '+1', '+44', '+971', '+65']
const COMPANY_SIZES = ['Individual', '1-5 Employees', '5-20 Employees', '20-50 Employees', '50-100 Employees', '100+ Employees']
const PRODUCTS = [
  { key: 'Office', icon: 'briefcase', label: 'Office' },
  { key: 'Books', icon: 'book', label: 'Books' },
  { key: 'Task', icon: 'grid', label: 'Task' },
]

const isDev = process.env.NODE_ENV !== 'production'

function BookDemoModal({ open, onClose }) {
  const [step, setStep] = useState('form') // form | otp | done
  const [code3, setCode3] = useState('+91')
  const [form, setForm] = useState({ name: '', phone: '', companySize: '', product: 'Office' })
  const [leadId, setLeadId] = useState(null)
  const [otp, setOtp] = useState('')
  const [devCode, setDevCode] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Close on Escape; lock body scroll while open.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  // Reset back to a fresh form a moment after the modal closes.
  useEffect(() => {
    if (open) return
    const t = setTimeout(() => {
      setStep('form')
      setForm({ name: '', phone: '', companySize: '', product: 'Office' })
      setLeadId(null); setOtp(''); setDevCode(null); setError('')
    }, 250)
    return () => clearTimeout(t)
  }, [open])

  if (!open) return null

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submitForm(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/demo-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          phone: `${code3} ${form.phone}`,
          firmSize: form.companySize,
          product: form.product,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not submit')
      setLeadId(data.id)
      if (data.devCode) setDevCode(data.devCode)
      setStep('otp')
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  async function verify(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/demo-request/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: leadId, code: otp }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Verification failed')
      setStep('done')
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  const inputCls =
    'w-full rounded-xl border border-cream/12 bg-char-800 px-4 py-3 pr-11 text-sm text-cream placeholder:text-cream-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 transition-colors'

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      role="dialog"
      aria-modal="true"
      aria-label="Book a demo"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-cream/12 bg-char-900 p-6 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.7)] sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-accent/[0.07] via-transparent to-accent-2/[0.07]" />
        <div className="relative z-10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-0 top-0 text-cream-muted transition-colors hover:text-cream"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h2 className="font-display mb-6 text-center text-2xl font-medium text-cream">Book Demo</h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</div>
        )}

        {step === 'form' && (
          <form onSubmit={submitForm} className="space-y-4">
            <div className="relative">
              <label htmlFor="bd-name" className="sr-only">Full Name</label>
              <input id="bd-name" required value={form.name} onChange={update('name')} className={inputCls} placeholder="Full Name" />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-cream-muted">
                <Icon name="user" small />
              </span>
            </div>

            <div className="flex gap-2">
              <label htmlFor="bd-code" className="sr-only">Country code</label>
              <select
                id="bd-code"
                value={code3}
                onChange={(e) => setCode3(e.target.value)}
                className="rounded-xl border border-cream/12 bg-char-800 px-3 py-3 text-sm text-cream focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 transition-colors"
              >
                {COUNTRY_CODES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <div className="relative flex-1">
                <label htmlFor="bd-phone" className="sr-only">Phone number</label>
                <input
                  id="bd-phone"
                  required
                  inputMode="tel"
                  value={form.phone}
                  onChange={update('phone')}
                  className={inputCls}
                  placeholder="Phone No."
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-cream-muted">
                  <Icon name="phone" small />
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="bd-size" className="mb-1 block text-xs font-medium text-cream-muted">Company Size</label>
              <select
                id="bd-size"
                value={form.companySize}
                onChange={update('companySize')}
                className="w-full rounded-xl border border-cream/12 bg-char-800 px-4 py-3 text-sm text-cream focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 transition-colors"
              >
                <option value=""></option>
                {COMPANY_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="pt-1">
              <div className="mb-3 flex items-center gap-3">
                <span className="h-px flex-1 bg-cream/12" />
                <span className="text-sm font-medium text-cream-muted">Select your product</span>
                <span className="h-px flex-1 bg-cream/12" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {PRODUCTS.map((p) => {
                  const selected = form.product === p.key
                  return (
                    <button
                      type="button"
                      key={p.key}
                      onClick={() => setForm((f) => ({ ...f, product: p.key }))}
                      aria-pressed={selected}
                      className={`relative flex flex-col items-center gap-2 rounded-xl border-2 px-2 py-4 transition-colors ${
                        selected
                          ? 'border-accent bg-accent/10 text-accent'
                          : 'border-cream/12 text-cream-muted hover:border-cream/25'
                      }`}
                    >
                      {selected && (
                        <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] text-white">✓</span>
                      )}
                      <Icon name={p.icon} />
                      <span className="text-sm font-medium">{p.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-linear-to-r from-accent to-accent-2 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/40 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:hover:scale-100"
            >
              {loading ? 'Sending code…' : '✓ Book a Demo'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={verify} className="space-y-4">
            <p className="text-sm text-cream-muted">
              Enter the 6-digit code we sent over WhatsApp to <strong className="text-cream">{code3} {form.phone}</strong>.
            </p>
            {isDev && devCode && (
              <p className="rounded border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700">Dev mode code: <strong>{devCode}</strong></p>
            )}
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              inputMode="numeric"
              maxLength={6}
              className="w-full rounded-xl border border-cream/12 bg-char-800 px-4 py-3 text-center text-lg tracking-widest text-cream focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 transition-colors"
              placeholder="••••••"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-linear-to-r from-accent to-accent-2 px-6 py-3 text-sm font-semibold text-white transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:hover:scale-100"
            >
              {loading ? 'Verifying…' : 'Verify & book'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="py-2 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-2xl text-accent">✓</div>
            <h3 className="font-display text-xl font-medium text-cream">You&apos;re all set</h3>
            <p className="mt-2 text-sm text-cream-muted">
              Thanks{form.name ? `, ${form.name.split(' ')[0]}` : ''}. Our team will reach out on WhatsApp shortly to schedule your {form.product} demo.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-full border border-cream/25 px-6 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-cream/10"
            >
              Done
            </button>
          </div>
        )}
        </div>
      </div>
    </div>
  )
}
