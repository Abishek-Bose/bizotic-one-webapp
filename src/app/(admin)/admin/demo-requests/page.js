'use client'

import { useEffect, useState } from 'react'

export default function DemoRequestsPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all | verified | unverified

  useEffect(() => {
    fetch('/api/demo-request')
      .then((r) => (r.ok ? r.json() : { requests: [] }))
      .then((d) => setRequests(d.requests || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const shown = requests.filter((r) =>
    filter === 'all' ? true : filter === 'verified' ? r.verified : !r.verified
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold" style={{ color: 'var(--foreground)' }}>Demo requests</h1>
        <div className="flex gap-1 rounded-lg border p-1" style={{ borderColor: 'var(--border)' }}>
          {['all', 'verified', 'unverified'].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1 text-sm capitalize ${filter === f ? 'bg-blue-600 text-white' : ''}`}
              style={filter === f ? {} : { color: 'var(--muted-foreground)' }}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border" style={{ borderColor: 'var(--border)', background: 'var(--card-bg)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Firm size</th>
              <th className="px-4 py-3 font-medium">Interested in</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">When</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center" style={{ color: 'var(--muted-foreground)' }}>Loading…</td></tr>
            ) : shown.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center" style={{ color: 'var(--muted-foreground)' }}>No demo requests yet.</td></tr>
            ) : shown.map((r) => (
              <tr key={r.id} className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
                <td className="px-4 py-3 font-medium">{r.name}</td>
                <td className="px-4 py-3">{r.phone}</td>
                <td className="px-4 py-3">{r.firmSize || '—'}</td>
                <td className="px-4 py-3">{r.product || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.verified ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {r.verified ? 'Verified' : 'Unverified'}
                  </span>
                </td>
                <td className="px-4 py-3">{new Date(r.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
