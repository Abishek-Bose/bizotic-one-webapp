'use client'

import { useState } from 'react'
import { Icon, SectionEyebrow } from '@/components/marketing/ui'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'

const FIRM_SIZES = ['Just me', '2–5', '6–15', '16–50', '50+']
const PRODUCTS = ['Full platform', 'GST & compliance', 'Invoicing', 'Client portal']

const BENEFITS = [
  '20-minute personalized walkthrough',
  'Built for CA, CS, CMA & tax firms',
  'No obligation — see if it fits',
]

const inputCls =
  'w-full rounded-xl border border-cream/12 bg-char-800 px-4 py-3 text-sm text-cream placeholder:text-cream-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 transition-colors'

export default function ContactPage() {
  const [step, setStep] = useState('form') // form | otp | done
  const [form, setForm] = useState({ name: '', phone: '', firmSize: '', product: '' })
  const [leadId, setLeadId] = useState(null)
  const [code, setCode] = useState('')
  const [devCode, setDevCode] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submitForm(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/demo-request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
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
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: leadId, code }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Verification failed')
      setStep('done')
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  return (
    <main className="relative overflow-hidden bg-char-950">
      {/* Cinematic ambient mesh — blue/teal glow on charcoal */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-[10%] -top-[8%] h-[520px] w-[520px] rounded-full bg-accent/15 blur-[140px]" />
        <div className="absolute -left-[12%] top-[30%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
      </div>

      {/* Giant ghost watermark */}
      <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">
        Demo
      </span>

      <div className="mx-auto grid max-w-6xl items-start gap-12 px-4 py-28 sm:px-6 md:grid-cols-2 lg:px-8 lg:py-36">
        {/* ── Left: pitch ──────────────────────────────────────────────── */}
        <div className="relative z-10">
          <Reveal as="p">
            <SectionEyebrow>Book a demo</SectionEyebrow>
          </Reveal>
          <SplitReveal
            as="h1"
            className="font-display mt-6 text-5xl font-medium leading-[0.95] tracking-tight text-cream md:text-6xl"
          >
            Book a demo
          </SplitReveal>
          <Reveal delay={150} as="p" className="mt-6 max-w-md text-lg leading-relaxed text-cream-muted">
            See how Bizotic One brings GST, invoicing, your client CRM and team into one workspace.
            We&apos;ll verify your number over WhatsApp and reach out to set up a walkthrough.
          </Reveal>
          <ul className="mt-10 space-y-5">
            {BENEFITS.map((item, i) => (
              <Reveal key={item} delay={250 + i * 60} as="li" className="flex items-start gap-4 text-cream-muted">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-[10px] font-bold text-accent">
                  ✓
                </span>
                <span className="text-sm leading-relaxed">{item}</span>
              </Reveal>
            ))}
          </ul>
        </div>

        {/* ── Right: form card ─────────────────────────────────────────── */}
        <Reveal delay={200} className="relative z-10">
          <div className="relative overflow-hidden rounded-[2rem] border border-cream/12 bg-char-900 p-8 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)]">
            <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-accent/[0.07] via-transparent to-accent-2/[0.07]" />
            <div className="relative z-10">
              {error && (
                <div className="mb-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</div>
              )}

              {step === 'form' && (
                <form onSubmit={submitForm} className="space-y-4">
                  <div>
                    <label htmlFor="name" className="mb-1 block text-sm font-medium text-cream">Full name</label>
                    <input id="name" required value={form.name} onChange={update('name')} className={inputCls} placeholder="Your name" />
                  </div>
                  <div>
                    <label htmlFor="phone" className="mb-1 block text-sm font-medium text-cream">WhatsApp number</label>
                    <input id="phone" required value={form.phone} onChange={update('phone')} className={inputCls} placeholder="+91 98765 43210" />
                  </div>
                  <div>
                    <label htmlFor="firmSize" className="mb-1 block text-sm font-medium text-cream">Firm size</label>
                    <select id="firmSize" value={form.firmSize} onChange={update('firmSize')} className={inputCls}>
                      <option value="">Select…</option>
                      {FIRM_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="product" className="mb-1 block text-sm font-medium text-cream">Interested in</label>
                    <select id="product" value={form.product} onChange={update('product')} className={inputCls}>
                      <option value="">Select…</option>
                      {PRODUCTS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full rounded-full bg-linear-to-r from-accent to-accent-2 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-black/40 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:hover:scale-100">
                    {loading ? 'Sending code…' : 'Send WhatsApp code'}
                  </button>
                </form>
              )}

              {step === 'otp' && (
                <form onSubmit={verify} className="space-y-4">
                  <p className="text-sm text-cream-muted">Enter the 6-digit code we sent to <strong className="text-cream">{form.phone}</strong>.</p>
                  {devCode && <p className="rounded border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700">Dev mode code: <strong>{devCode}</strong></p>}
                  <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6}
                    className={`${inputCls} text-center text-lg tracking-widest`} placeholder="••••••" />
                  <button type="submit" disabled={loading}
                    className="w-full rounded-full bg-linear-to-r from-accent to-accent-2 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-black/40 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:hover:scale-100">
                    {loading ? 'Verifying…' : 'Verify & book'}
                  </button>
                </form>
              )}

              {step === 'done' && (
                <div className="text-center">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-accent-2/30 bg-accent-2/15 text-accent-2">
                    <Icon name="sparkles" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-cream">You&apos;re all set</h3>
                  <p className="mt-2 text-sm text-cream-muted">Thanks, {form.name.split(' ')[0]}. Our team will reach out on WhatsApp shortly to schedule your demo.</p>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </main>
  )
}
