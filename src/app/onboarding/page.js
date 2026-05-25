'use client'

import { useState } from 'react'

const TEAM_SIZES = ['Just me', '2–5', '6–15', '16–50', '50+']

export default function OnboardingPage() {
  const [form, setForm] = useState({ firmName: '', gstin: '', teamSize: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save')
      window.location.href = '/admin/dashboard'
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground placeholder-(--gray-500) outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-[rgba(var(--primary-rgb),0.15)]'

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-(--card-border) bg-(--card-bg) p-8 shadow-sm">
        <img src="/logo.png" alt="Bizotic" className="mx-auto mb-6 h-12 w-auto" />
        <h1 className="mb-1 text-center text-2xl font-semibold text-foreground">Set up your firm</h1>
        <p className="mb-6 text-center text-sm text-(--body-color)">
          A few details to tailor your workspace. Your 14-day trial starts now.
        </p>

        {error && (
          <div className="mb-4 rounded-md border border-(--danger) bg-(--danger-light) px-3 py-2 text-sm text-(--danger)">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="firmName" className="mb-1 block text-sm font-medium text-foreground">Firm name</label>
            <input id="firmName" type="text" required value={form.firmName} onChange={update('firmName')}
              className={inputClass}
              placeholder="Acme & Co. Chartered Accountants" />
          </div>
          <div>
            <label htmlFor="gstin" className="mb-1 block text-sm font-medium text-foreground">
              GSTIN <span className="text-(--gray-500)">(optional)</span>
            </label>
            <input id="gstin" type="text" value={form.gstin} onChange={update('gstin')}
              className={`${inputClass} uppercase`}
              placeholder="22AAAAA0000A1Z5" />
          </div>
          <div>
            <label htmlFor="teamSize" className="mb-1 block text-sm font-medium text-foreground">Team size</label>
            <select id="teamSize" value={form.teamSize} onChange={update('teamSize')} className={inputClass}>
              <option value="">Select…</option>
              {TEAM_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button type="submit" disabled={loading}
            className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? 'Setting up…' : 'Enter Bizotic'}
          </button>
        </form>
      </div>
    </div>
  )
}
