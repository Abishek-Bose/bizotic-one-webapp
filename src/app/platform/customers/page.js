'use client'

import { useEffect, useState } from 'react'
import FirmActionsMenu from '@/components/platform/FirmActionsMenu'

const STATUS_OPTIONS = ['', 'TRIALING', 'ACTIVE', 'PAST_DUE', 'PAUSED', 'CANCELLED']

function StatCard({ label, value, accent }) {
  return (
    <div style={{ background: 'white', borderRadius: 8, padding: '14px 18px', border: '1px solid #e2e8f0', minWidth: 130 }}>
      <div style={{ fontSize: 12, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: accent || '#0f172a' }}>{value}</div>
    </div>
  )
}

function StatusBadge({ status }) {
  const colors = {
    TRIALING: { bg: '#dbeafe', fg: '#1e40af' },
    ACTIVE: { bg: '#dcfce7', fg: '#166534' },
    PAST_DUE: { bg: '#fef3c7', fg: '#854d0e' },
    PAUSED: { bg: '#fee2e2', fg: '#991b1b' },
    CANCELLED: { bg: '#e2e8f0', fg: '#475569' },
  }
  const c = colors[status] || { bg: '#e2e8f0', fg: '#475569' }
  return (
    <span style={{ background: c.bg, color: c.fg, fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10 }}>
      {status || '—'}
    </span>
  )
}

function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function CustomersPage() {
  const [stats, setStats] = useState(null)
  const [data, setData] = useState({ organizations: [], total: 0, page: 1, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [plans, setPlans] = useState([])
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (status) params.set('status', status)
    params.set('page', String(page))
    Promise.all([
      fetch(`/api/platform/organizations?${params.toString()}`).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/platform/stats').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([orgs, st]) => {
        if (cancelled) return
        if (orgs) setData(orgs)
        if (st) setStats(st)
        setLoading(false)
      })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [search, status, page, reloadTick])

  useEffect(() => {
    let cancelled = false
    fetch('/api/platform/plans')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && d) setPlans(d.plans || []) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>Customers</h1>
      <p style={{ color: '#64748b', marginBottom: 20, fontSize: 14 }}>
        Every firm subscribed to Bizotic One CRM, across all plans and stages.
      </p>

      {stats && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <StatCard label="Total firms" value={stats.total} />
          <StatCard label="Active" value={stats.active} accent="#166534" />
          <StatCard label="Trialing" value={stats.trialing} accent="#1e40af" />
          <StatCard label="Past due" value={stats.pastDue} accent="#854d0e" />
          <StatCard label="Paused" value={stats.paused} accent="#991b1b" />
          <StatCard label="Cancelled" value={stats.cancelled} accent="#475569" />
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <input
          type="search"
          placeholder="Search by name, slug, or GSTIN…"
          value={search}
          onChange={(e) => { setPage(1); setSearch(e.target.value) }}
          style={{ flex: 1, padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 14 }}
        />
        <select
          value={status}
          onChange={(e) => { setPage(1); setStatus(e.target.value) }}
          style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 14, background: 'white' }}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s || 'all'} value={s}>{s || 'All statuses'}</option>
          ))}
        </select>
      </div>

      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead style={{ background: '#f1f5f9', textAlign: 'left' }}>
            <tr>
              <th style={{ padding: 12 }}>Firm</th>
              <th style={{ padding: 12 }}>Plan</th>
              <th style={{ padding: 12 }}>Status</th>
              <th style={{ padding: 12 }}>Trial ends</th>
              <th style={{ padding: 12 }}>Period ends</th>
              <th style={{ padding: 12, textAlign: 'right' }}>Users</th>
              <th style={{ padding: 12 }}>Created</th>
              <th style={{ padding: 12, width: 80 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={8} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Loading…</td></tr>
            )}
            {!loading && data.organizations.length === 0 && (
              <tr><td colSpan={8} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>No firms match.</td></tr>
            )}
            {!loading && data.organizations.map((o) => (
              <tr key={o.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                <td style={{ padding: 12 }}>
                  <div style={{ fontWeight: 600 }}>{o.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{o.slug}{o.gstin ? ` · ${o.gstin}` : ''}</div>
                </td>
                <td style={{ padding: 12 }}>
                  {o.subscription?.plan ? `${o.subscription.plan.code} · ${o.subscription.plan.cycle}` : '—'}
                </td>
                <td style={{ padding: 12 }}><StatusBadge status={o.subscription?.status} /></td>
                <td style={{ padding: 12, color: '#475569' }}>{fmtDate(o.subscription?.trialEndsAt)}</td>
                <td style={{ padding: 12, color: '#475569' }}>{fmtDate(o.subscription?.currentPeriodEnd)}</td>
                <td style={{ padding: 12, textAlign: 'right' }}>{o.userCount}</td>
                <td style={{ padding: 12, color: '#475569' }}>{fmtDate(o.createdAt)}</td>
                <td style={{ padding: 12 }}>
                  <FirmActionsMenu org={o} plans={plans} onChange={() => setReloadTick((n) => n + 1)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12, alignItems: 'center', fontSize: 13 }}>
          <span style={{ color: '#64748b', marginRight: 8 }}>Page {data.page} of {data.totalPages}</span>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={{ padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: 4, background: 'white', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}>
            Prev
          </button>
          <button type="button" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}
            style={{ padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: 4, background: 'white', cursor: page >= data.totalPages ? 'not-allowed' : 'pointer' }}>
            Next
          </button>
        </div>
      )}
    </div>
  )
}
