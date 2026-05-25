'use client'

import { useEffect, useState } from 'react'
import { UserCog } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Pagination from '@/components/Pagination'
import { useToast } from '@/components/Toast'

// Admin-only management of accounting clients — primarily exists so the
// `bdm` owner can be assigned/reassigned per accounting client (the API has
// accepted bdmId since Phase 8; this page is the missing UI surface).
export default function AccountingClientsManagePage() {
  const [clients, setClients] = useState([])
  const [users, setUsers] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')
  const toast = useToast()

  async function load() {
    setLoading(true)
    try {
      const res = await fetch(`/api/accounting-clients?page=${page}&limit=25`)
      const data = await res.json()
      setClients(data.clients || [])
      setTotalPages(data.totalPages || 1)
      setTotal(data.total || 0)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [page])
  useEffect(() => {
    fetch('/api/users?limit=200')
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((d) => setUsers(d.users || []))
      .catch(() => {})
  }, [])

  async function setBdm(clientId, userId) {
    setSavingId(clientId)
    try {
      const res = await fetch(`/api/accounting-clients/${clientId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bdmId: userId || null }),
      })
      if (res.ok) {
        toast.success(userId ? 'BDM assigned' : 'BDM cleared')
        load()
      } else {
        const d = await res.json().catch(() => ({}))
        toast.error(d.error || 'Failed to update BDM')
      }
    } finally {
      setSavingId('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Accounting clients', 'Manage']} title="Accounting clients — manage BDM" />

      <p className="text-sm text-[var(--gray-500)]">
        Assign a BDM to each accounting client. Filings without an explicit assignee fall back to the client&apos;s BDM (see the Practice Ops dashboard).
      </p>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left">Client</th>
              <th className="px-4 py-3 text-left">Code</th>
              <th className="px-4 py-3 text-left">GSTIN</th>
              <th className="px-4 py-3 text-left">Phone</th>
              <th className="px-4 py-3 text-right">Filings</th>
              <th className="px-4 py-3 text-left">
                <span className="inline-flex items-center gap-1.5"><UserCog size={13} /> BDM</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">Loading…</td></tr>
            ) : clients.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">No accounting clients yet.</td></tr>
            ) : clients.map((c) => (
              <tr key={c.id} className="table-row">
                <td className="px-4 py-3 font-medium text-[var(--foreground)]">{c.clientName}</td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--gray-500)]">{c.clientShortCode}</td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--gray-500)]">{c.gstin || '—'}</td>
                <td className="px-4 py-3 text-[var(--gray-500)]">{c.phone || '—'}</td>
                <td className="px-4 py-3 text-right text-[var(--gray-500)]">{c._count?.gstFilings ?? 0}</td>
                <td className="px-4 py-3">
                  <select
                    value={c.bdm?.id || ''}
                    onChange={(e) => setBdm(c.id, e.target.value)}
                    disabled={savingId === c.id}
                    className="rounded border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-1 text-xs text-[var(--foreground)] disabled:opacity-50"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={25} />
    </div>
  )
}
