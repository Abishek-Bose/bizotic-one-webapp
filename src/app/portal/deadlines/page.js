'use client'

import { useEffect, useState } from 'react'
import PortalNav from '@/components/portal/PortalNav'

const BUCKETS = [
  { key: 'overdue', label: 'Overdue', accent: 'border-red-300 bg-red-50', dot: 'bg-red-500' },
  { key: 'dueSoon', label: 'Due soon (7 days)', accent: 'border-amber-300 bg-amber-50', dot: 'bg-amber-500' },
  { key: 'upcoming', label: 'Upcoming', accent: 'border-slate-200 bg-white', dot: 'bg-slate-400' },
]

function fmt(d) {
  return d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
}

export default function PortalDeadlinesPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/portal/deadlines')
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const total = data ? (data.overdue.length + data.dueSoon.length + data.upcoming.length) : 0

  return (
    <>
      <PortalNav />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Deadlines</h1>
        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : total === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-400">
            You have no upcoming deadlines. 🎉
          </div>
        ) : (
          <div className="space-y-8">
            {BUCKETS.map((b) => {
              const items = data[b.key] || []
              if (items.length === 0) return null
              return (
                <section key={b.key}>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                    <span className={`h-2 w-2 rounded-full ${b.dot}`} /> {b.label} <span className="text-slate-400">({items.length})</span>
                  </h2>
                  <div className="space-y-2">
                    {items.map((it) => (
                      <div key={it.id} className={`flex items-center justify-between rounded-xl border px-4 py-3 ${b.accent}`}>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{it.title}</p>
                          <p className="truncate text-xs text-slate-500">{it.kind}{it.subtitle ? ` · ${it.subtitle}` : ''}</p>
                        </div>
                        <div className="ml-4 shrink-0 text-right">
                          <p className="text-sm font-semibold text-slate-700">{fmt(it.due)}</p>
                          <p className="text-xs text-slate-400">{it.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </main>
    </>
  )
}
