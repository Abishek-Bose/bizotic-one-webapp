'use client'

import { useEffect, useState } from 'react'

const ACTION_OPTIONS = [
  '', 'suspend', 'resume', 'change_plan', 'extend_trial',
  'view_as_start', 'view_as_end', 'write_during_support',
]

function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

function ActionBadge({ action }) {
  const colors = {
    suspend: { bg: '#fee2e2', fg: '#991b1b' },
    resume: { bg: '#dcfce7', fg: '#166534' },
    change_plan: { bg: '#dbeafe', fg: '#1e40af' },
    extend_trial: { bg: '#fef3c7', fg: '#854d0e' },
    view_as_start: { bg: '#ede9fe', fg: '#5b21b6' },
    view_as_end: { bg: '#e2e8f0', fg: '#475569' },
    write_during_support: { bg: '#ffe4e6', fg: '#9f1239' },
  }
  const c = colors[action] || { bg: '#e2e8f0', fg: '#475569' }
  return (
    <span style={{ background: c.bg, color: c.fg, fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10 }}>
      {action}
    </span>
  )
}

export default function AuditPage() {
  const [data, setData] = useState({ entries: [], total: 0, page: 1, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams()
    if (action) params.set('action', action)
    params.set('page', String(page))
    fetch(`/api/platform/audit?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return
        if (d) setData(d)
        setLoading(false)
      })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [action, page])

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>Operator audit log</h1>
      <p style={{ color: '#64748b', marginBottom: 20, fontSize: 14 }}>
        Every action taken by a Bizotic operator across all customer firms.
      </p>

      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <select value={action} onChange={(e) => { setPage(1); setAction(e.target.value) }}
          style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 14, background: 'white' }}>
          {ACTION_OPTIONS.map((a) => (
            <option key={a || 'all'} value={a}>{a || 'All actions'}</option>
          ))}
        </select>
      </div>

      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead style={{ background: '#f1f5f9', textAlign: 'left' }}>
            <tr>
              <th style={{ padding: 12 }}>When</th>
              <th style={{ padding: 12 }}>Action</th>
              <th style={{ padding: 12 }}>Operator</th>
              <th style={{ padding: 12 }}>Target firm</th>
              <th style={{ padding: 12 }}>Details</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Loading…</td></tr>
            )}
            {!loading && data.entries.length === 0 && (
              <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>No audit entries.</td></tr>
            )}
            {!loading && data.entries.map((e) => (
              <tr key={e.id} style={{ borderTop: '1px solid #e2e8f0', verticalAlign: 'top' }}>
                <td style={{ padding: 12, color: '#475569', whiteSpace: 'nowrap' }}>{fmtDate(e.createdAt)}</td>
                <td style={{ padding: 12 }}><ActionBadge action={e.action} /></td>
                <td style={{ padding: 12 }}>
                  <div style={{ fontWeight: 600 }}>{e.operator?.name || '—'}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{e.operator?.email}</div>
                </td>
                <td style={{ padding: 12 }}>
                  {e.targetOrg ? (
                    <>
                      <div style={{ fontWeight: 600 }}>{e.targetOrg.name || '—'}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{e.targetOrg.slug}</div>
                    </>
                  ) : <span style={{ color: '#64748b' }}>—</span>}
                </td>
                <td style={{ padding: 12 }}>
                  {e.payload ? (
                    <pre style={{ margin: 0, fontSize: 11, background: '#f8fafc', padding: 8, borderRadius: 4, color: '#0f172a', overflow: 'auto', maxWidth: 400 }}>
                      {JSON.stringify(e.payload, null, 2)}
                    </pre>
                  ) : <span style={{ color: '#64748b' }}>—</span>}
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
            style={{ padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: 4, background: 'white', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}>Prev</button>
          <button type="button" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}
            style={{ padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: 4, background: 'white', cursor: page >= data.totalPages ? 'not-allowed' : 'pointer' }}>Next</button>
        </div>
      )}
    </div>
  )
}
