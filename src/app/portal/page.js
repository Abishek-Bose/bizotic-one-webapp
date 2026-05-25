'use client'

import { useEffect, useState } from 'react'
import PortalNav from '@/components/portal/PortalNav'

const STATUS_COLORS = {
  FILED: 'bg-emerald-100 text-emerald-700',
  PENDING: 'bg-amber-100 text-amber-700',
  OVERDUE: 'bg-red-100 text-red-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
}

function Badge({ value }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[value] || 'bg-slate-100 text-slate-600'}`}>{value}</span>
}

export default function PortalStatusPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/portal/status')
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <PortalNav clientName={data?.client?.clientName} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Your status</h1>
        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : (
          <div className="space-y-8">
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">GST filings</h2>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="px-4 py-2 font-medium">Type</th><th className="px-4 py-2 font-medium">Period</th>
                    <th className="px-4 py-2 font-medium">Due</th><th className="px-4 py-2 font-medium">Status</th>
                  </tr></thead>
                  <tbody>
                    {(data?.filings || []).length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No filings yet.</td></tr>
                    ) : data.filings.map((f) => (
                      <tr key={f.id} className="border-b border-slate-100">
                        <td className="px-4 py-2">{f.filingType}</td>
                        <td className="px-4 py-2">{new Date(f.month).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</td>
                        <td className="px-4 py-2">{f.dueDate ? new Date(f.dueDate).toLocaleDateString('en-IN') : '—'}</td>
                        <td className="px-4 py-2"><Badge value={f.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Work in progress</h2>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="px-4 py-2 font-medium">Category</th><th className="px-4 py-2 font-medium">Description</th>
                    <th className="px-4 py-2 font-medium">Deadline</th><th className="px-4 py-2 font-medium">Status</th>
                  </tr></thead>
                  <tbody>
                    {(data?.tasks || []).length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No active work.</td></tr>
                    ) : data.tasks.map((t) => (
                      <tr key={t.id} className="border-b border-slate-100">
                        <td className="px-4 py-2">{t.category}</td>
                        <td className="px-4 py-2 text-slate-600">{t.description}</td>
                        <td className="px-4 py-2">{new Date(t.deadline).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-2"><Badge value={t.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  )
}
