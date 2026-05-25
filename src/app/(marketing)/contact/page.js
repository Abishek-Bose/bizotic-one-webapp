'use client'

import { useState } from 'react'

const display = 'font-[family-name:var(--font-sora)]'
const FIRM_SIZES = ['Just me', '2–5', '6–15', '16–50', '50+']
const PRODUCTS = ['Full platform', 'GST & compliance', 'Invoicing', 'Client portal']

const inputCls =
  'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20'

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
    <main className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 md:grid-cols-2 lg:px-8">
      <div>
        <h1 className={`${display} text-4xl font-bold tracking-tight md:text-5xl`}>Book a demo</h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-500">
          See how Bizotic One brings GST, invoicing, your client CRM and team into one workspace.
          We&apos;ll verify your number over WhatsApp and reach out to set up a walkthrough.
        </p>
        <ul className="mt-8 space-y-3 text-sm text-slate-600">
          <li>· 20-minute personalized walkthrough</li>
          <li>· Built for CA, CS, CMA &amp; tax firms</li>
          <li>· No obligation — see if it fits</li>
        </ul>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        {step === 'form' && (
          <form onSubmit={submitForm} className="space-y-4">
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
              <input id="name" required value={form.name} onChange={update('name')} className={inputCls} placeholder="Your name" />
            </div>
            <div>
              <label htmlFor="phone" className="mb-1 block text-sm font-medium text-slate-700">WhatsApp number</label>
              <input id="phone" required value={form.phone} onChange={update('phone')} className={inputCls} placeholder="+91 98765 43210" />
            </div>
            <div>
              <label htmlFor="firmSize" className="mb-1 block text-sm font-medium text-slate-700">Firm size</label>
              <select id="firmSize" value={form.firmSize} onChange={update('firmSize')} className={inputCls}>
                <option value="">Select…</option>
                {FIRM_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="product" className="mb-1 block text-sm font-medium text-slate-700">Interested in</label>
              <select id="product" value={form.product} onChange={update('product')} className={inputCls}>
                <option value="">Select…</option>
                {PRODUCTS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <button type="submit" disabled={loading}
              className="w-full rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 disabled:opacity-60">
              {loading ? 'Sending code…' : 'Send WhatsApp code'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={verify} className="space-y-4">
            <p className="text-sm text-slate-600">Enter the 6-digit code we sent to <strong>{form.phone}</strong>.</p>
            {devCode && <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-700">Dev mode code: <strong>{devCode}</strong></p>}
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6}
              className={`${inputCls} text-center text-lg tracking-widest`} placeholder="••••••" />
            <button type="submit" disabled={loading}
              className="w-full rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
              {loading ? 'Verifying…' : 'Verify & book'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-600">✓</div>
            <h3 className={`${display} text-xl font-bold`}>You&apos;re all set</h3>
            <p className="mt-2 text-sm text-slate-600">Thanks, {form.name.split(' ')[0]}. Our team will reach out on WhatsApp shortly to schedule your demo.</p>
          </div>
        )}
      </div>
    </main>
  )
}
