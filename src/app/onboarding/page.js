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

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-6 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <img src="/logo.png" alt="Bizotic" className="mx-auto mb-6 h-12 w-auto" />
        <h1 className="mb-1 text-center text-2xl font-semibold text-gray-900">Set up your firm</h1>
        <p className="mb-6 text-center text-sm text-gray-500">
          A few details to tailor your workspace. Your 14-day trial starts now.
        </p>

        {error && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="firmName" className="mb-1 block text-sm font-medium text-gray-700">Firm name</label>
            <input id="firmName" type="text" required value={form.firmName} onChange={update('firmName')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              placeholder="Acme & Co. Chartered Accountants" />
          </div>
          <div>
            <label htmlFor="gstin" className="mb-1 block text-sm font-medium text-gray-700">GSTIN <span className="text-gray-400">(optional)</span></label>
            <input id="gstin" type="text" value={form.gstin} onChange={update('gstin')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm uppercase focus:border-gray-900 focus:outline-none"
              placeholder="22AAAAA0000A1Z5" />
          </div>
          <div>
            <label htmlFor="teamSize" className="mb-1 block text-sm font-medium text-gray-700">Team size</label>
            <select id="teamSize" value={form.teamSize} onChange={update('teamSize')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none">
              <option value="">Select…</option>
              {TEAM_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button type="submit" disabled={loading}
            className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60">
            {loading ? 'Setting up…' : 'Enter Bizotic'}
          </button>
        </form>
      </div>
    </div>
  )
}
