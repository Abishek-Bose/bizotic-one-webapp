'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, CheckCircle2, XCircle, Ban, Users, X, Search, Trash2 } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import WfhRequestApplyModal from './WfhRequestApplyModal'
import WfhTodayList from './WfhTodayList'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  APPROVED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  CANCELLED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

const STATUSES = ['', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
}

function daysBetween(start, end) {
  const ms = new Date(end).setHours(0, 0, 0, 0) - new Date(start).setHours(0, 0, 0, 0)
  return Math.max(1, Math.round(ms / 86400000) + 1)
}

export default function WfhRequestsTable({ mode = 'employee', title = 'Work From Home Requests' }) {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showApply, setShowApply] = useState(false)
  const [decisionFor, setDecisionFor] = useState(null)
  const [decisionNote, setDecisionNote] = useState('')
  const [tab, setTab] = useState('requests') // 'requests' | 'today'
  const [showGrantAll, setShowGrantAll] = useState(false)
  const [grantStart, setGrantStart] = useState('')
  const [grantEnd, setGrantEnd] = useState('')
  const [grantReason, setGrantReason] = useState('')
  const [grantLoading, setGrantLoading] = useState(false)
  const [grantUsers, setGrantUsers] = useState([])
  const [grantSelected, setGrantSelected] = useState(() => new Set())
  const [grantSearch, setGrantSearch] = useState('')
  const [grantReplace, setGrantReplace] = useState(false)
  const toast = useToast()

  const isAdmin = mode === 'admin'

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (statusFilter) params.set('status', statusFilter)
      const res = await fetch(`/api/wfh-requests?${params}`)
      const data = await res.json()
      setRequests(data.requests || [])
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchRequests() }, [fetchRequests])
  useEffect(() => { setPage(1) }, [statusFilter])

  async function handleCancel(req) {
    if (!confirm('Cancel this WFH request?')) return
    const res = await fetch(`/api/wfh-requests/${req.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'CANCELLED' }),
    })
    if (res.ok) {
      toast.success('Request cancelled')
      fetchRequests()
    } else {
      const d = await res.json().catch(() => ({}))
      toast.error(d.error || 'Failed to cancel')
    }
  }

  async function handleAdminCancel(req) {
    const reason = prompt(`Cancel ${req.user?.name || 'employee'}'s approved WFH (${formatDate(req.startDate)} → ${formatDate(req.endDate)})?\n\nOptional reason (visible to the employee):`)
    if (reason === null) return // user hit Cancel on the prompt
    const res = await fetch(`/api/wfh-requests/${req.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'CANCELLED', reviewNotes: reason || undefined }),
    })
    if (res.ok) {
      toast.success('WFH cancelled')
      fetchRequests()
    } else {
      const d = await res.json().catch(() => ({}))
      toast.error(d.error || 'Failed to cancel')
    }
  }

  async function handleAdminDelete(req) {
    if (!confirm(`Permanently delete this WFH entry for ${req.user?.name || 'this employee'}?\n\nThis removes the record entirely — use Cancel instead if you want to keep an audit trail.`)) return
    const res = await fetch(`/api/wfh-requests/${req.id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('WFH entry deleted')
      fetchRequests()
    } else {
      const d = await res.json().catch(() => ({}))
      toast.error(d.error || 'Failed to delete')
    }
  }

  function openDecision(request, action) {
    setDecisionFor({ request, action })
    setDecisionNote('')
  }

  async function openGrantAll() {
    // Default to today → today (single office-wide WFH day) so a quick grant
    // is one click + Submit.
    const today = new Date().toISOString().slice(0, 10)
    setGrantStart(today)
    setGrantEnd(today)
    setGrantReason('')
    setGrantSearch('')
    setGrantReplace(false)
    setShowGrantAll(true)
    try {
      const res = await fetch('/api/users?limit=500&active=true')
      const data = await res.json()
      const list = data.users || []
      setGrantUsers(list)
      // Default selection = everyone (preserves the existing "grant to all"
      // ergonomics with one click + submit).
      setGrantSelected(new Set(list.map(u => u.id)))
    } catch {
      toast.error('Failed to load employee list')
    }
  }

  async function submitGrantAll(e) {
    e.preventDefault()
    if (!grantStart || !grantEnd) { toast.error('Pick start and end dates'); return }
    if (new Date(grantEnd) < new Date(grantStart)) {
      toast.error('End date cannot be before start date'); return
    }
    if (grantSelected.size === 0) { toast.error('Pick at least one employee'); return }
    // If all loaded users are selected, omit userIds — server treats it as
    // "grant to everyone" which also sweeps in any user the client list
    // missed (paginated edge cases).
    const allSelected = grantUsers.length > 0 && grantSelected.size === grantUsers.length
    setGrantLoading(true)
    try {
      const res = await fetch('/api/wfh-requests/grant-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startDate: grantStart,
          endDate: grantEnd,
          reason: grantReason || undefined,
          userIds: allSelected ? undefined : Array.from(grantSelected),
          replaceConflicts: grantReplace,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Failed to grant WFH')
        return
      }
      const created = data.created || 0
      const replaced = data.replaced || 0
      const skipped = data.skipped || 0
      const parts = [`Created ${created} WFH ${created === 1 ? 'entry' : 'entries'}`]
      if (replaced > 0) parts.push(`replaced ${replaced} existing`)
      if (skipped > 0) parts.push(`skipped ${skipped} (already had requests)`)
      toast.success(parts.join(', '))
      setShowGrantAll(false)
      fetchRequests()
    } catch {
      toast.error('Network error')
    } finally {
      setGrantLoading(false)
    }
  }

  async function submitDecision() {
    if (!decisionFor) return
    const res = await fetch(`/api/wfh-requests/${decisionFor.request.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: decisionFor.action, reviewNotes: decisionNote }),
    })
    if (res.ok) {
      toast.success(decisionFor.action === 'APPROVED' ? 'WFH approved' : 'WFH rejected')
      setDecisionFor(null)
      setDecisionNote('')
      fetchRequests()
    } else {
      const d = await res.json().catch(() => ({}))
      toast.error(d.error || 'Failed to update')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'HR', 'WFH Requests']} title={title}>
        {isAdmin && (
          <button
            onClick={openGrantAll}
            className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
            title="Create approved WFH entries for selected employees (all by default)"
          >
            <Users size={15} /> Grant WFH
          </button>
        )}
        {!isAdmin && (
          <button onClick={() => setShowApply(true)} className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Request WFH
          </button>
        )}
      </PageHeader>

      <div className="flex border-b border-[var(--card-border)]">
        <button
          onClick={() => setTab('requests')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'requests'
              ? 'border-[var(--primary)] text-[var(--primary)]'
              : 'border-transparent text-[var(--gray-500)] hover:text-[var(--foreground)]'
          }`}
        >
          {isAdmin ? 'All Requests' : 'My Requests'}
        </button>
        <button
          onClick={() => setTab('today')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'today'
              ? 'border-[var(--primary)] text-[var(--primary)]'
              : 'border-transparent text-[var(--gray-500)] hover:text-[var(--foreground)]'
          }`}
        >
          Who&apos;s WFH Today
        </button>
      </div>

      {tab === 'today' ? (
        <WfhTodayList />
      ) : (
        <>
      <div className="flex flex-wrap items-center gap-3">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-input w-40! flex-none">
          {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                {isAdmin && <th className="px-4 py-3 text-left">Employee</th>}
                <th className="px-4 py-3 text-left">From</th>
                <th className="px-4 py-3 text-left">To</th>
                <th className="px-4 py-3 text-left">Days</th>
                <th className="px-4 py-3 text-left">Reason</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Reviewed By</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: isAdmin ? 8 : 7 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    {isAdmin ? 'No WFH requests.' : 'You have not submitted any WFH requests yet.'}
                  </td>
                </tr>
              ) : (
                requests.map(r => (
                  <tr key={r.id} className="table-row">
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--foreground)]">{r.user?.name || '—'}</div>
                        <div className="text-xs text-[var(--gray-500)]">{r.user?.employeeId || r.user?.email}</div>
                      </td>
                    )}
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(r.startDate)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(r.endDate)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{daysBetween(r.startDate, r.endDate)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)] max-w-xs truncate" title={r.reason}>{r.reason}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[r.status] || ''}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">
                      {r.reviewedBy?.name || '—'}
                      {r.reviewNotes && <div className="text-xs italic truncate max-w-[180px]" title={r.reviewNotes}>“{r.reviewNotes}”</div>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isAdmin ? (
                        r.status === 'PENDING' ? (
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => openDecision(r, 'APPROVED')}
                              title="Approve"
                              className="rounded p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-950"
                            >
                              <CheckCircle2 size={16} />
                            </button>
                            <button
                              onClick={() => openDecision(r, 'REJECTED')}
                              title="Reject"
                              className="rounded p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                            >
                              <XCircle size={16} />
                            </button>
                          </div>
                        ) : r.status === 'APPROVED' ? (
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleAdminCancel(r)}
                              title="Cancel WFH (notifies employee, keeps audit record)"
                              className="rounded p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950"
                            >
                              <Ban size={15} />
                            </button>
                            <button
                              onClick={() => handleAdminDelete(r)}
                              title="Delete permanently (no audit record)"
                              className="rounded p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex justify-end">
                            <button
                              onClick={() => handleAdminDelete(r)}
                              title="Delete permanently"
                              className="rounded p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )
                      ) : r.status === 'PENDING' ? (
                        <button
                          onClick={() => handleCancel(r)}
                          title="Cancel request"
                          className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
                        >
                          <Ban size={16} />
                        </button>
                      ) : (
                        <span className="text-xs text-[var(--gray-500)]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <WfhRequestApplyModal
        open={showApply}
        onClose={() => setShowApply(false)}
        onSaved={() => { fetchRequests(); toast.success('WFH request submitted') }}
      />

      {showGrantAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={submitGrantAll} className="card w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3">
              <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                <Users size={16} /> Grant WFH
              </h2>
              <button type="button" onClick={() => setShowGrantAll(false)} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4 p-5 overflow-y-auto">
              <p className="text-xs text-[var(--gray-500)]">
                Creates an <strong className="text-[var(--foreground)]">APPROVED</strong> WFH entry for the selected employees
                in the date range below. Anyone who already has a pending or approved
                request that overlaps will be skipped.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">From *</label>
                  <DateInput
                    required
                    value={grantStart}
                    onChange={e => setGrantStart(e.target.value)}
                    className="form-input w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">To *</label>
                  <DateInput
                    required
                    value={grantEnd}
                    onChange={e => setGrantEnd(e.target.value)}
                    className="form-input w-full"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Reason (optional)</label>
                <input
                  type="text"
                  value={grantReason}
                  onChange={e => setGrantReason(e.target.value)}
                  placeholder="e.g. Office closure, Monsoon, Power outage…"
                  className="form-input w-full"
                />
                <p className="mt-1 text-[11px] text-[var(--gray-500)]">Default: &ldquo;Office-wide WFH&rdquo;</p>
              </div>

              <label className="flex items-start gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={grantReplace}
                  onChange={e => setGrantReplace(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <div className="flex-1">
                  <p className="text-sm font-medium text-[var(--foreground)]">Replace existing overlapping WFH</p>
                  <p className="text-[11px] text-[var(--gray-500)] mt-0.5">
                    When off, employees with a pending or approved WFH that overlaps these dates are skipped (their existing entry stays).
                    When on, those overlapping entries are cancelled (audit kept) and the new grant is created instead.
                  </p>
                </div>
              </label>

              {/* Employee selection */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--gray-500)]">
                    Employees ({grantSelected.size}/{grantUsers.length} selected)
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setGrantSelected(new Set(grantUsers.map(u => u.id)))}
                      className="text-xs font-medium text-[var(--primary)] hover:underline"
                    >
                      Select all
                    </button>
                    <span className="text-[var(--gray-300)]">|</span>
                    <button
                      type="button"
                      onClick={() => setGrantSelected(new Set())}
                      className="text-xs font-medium text-[var(--gray-500)] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="relative mb-2">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
                  <input
                    type="text"
                    value={grantSearch}
                    onChange={e => setGrantSearch(e.target.value)}
                    placeholder="Search by name, email, or employee ID…"
                    className="form-input w-full pl-9"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--card-border)]">
                  {grantUsers.length === 0 ? (
                    <p className="p-4 text-center text-xs text-[var(--gray-500)]">Loading employees…</p>
                  ) : (
                    grantUsers
                      .filter(u => {
                        const q = grantSearch.trim().toLowerCase()
                        if (!q) return true
                        return (
                          (u.name || '').toLowerCase().includes(q) ||
                          (u.email || '').toLowerCase().includes(q) ||
                          (u.employeeId || '').toLowerCase().includes(q)
                        )
                      })
                      .map(u => {
                        const checked = grantSelected.has(u.id)
                        return (
                          <label
                            key={u.id}
                            className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-[var(--background)] border-b border-[var(--card-border)] last:border-b-0"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                setGrantSelected(prev => {
                                  const next = new Set(prev)
                                  if (next.has(u.id)) next.delete(u.id); else next.add(u.id)
                                  return next
                                })
                              }}
                              className="rounded"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-[var(--foreground)] truncate">{u.name}</p>
                              <p className="text-[11px] text-[var(--gray-500)] truncate">
                                {u.employeeId ? `${u.employeeId} · ` : ''}{u.role?.replace('_', ' ')}
                              </p>
                            </div>
                          </label>
                        )
                      })
                  )}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--card-border)] p-4">
              <button
                type="button"
                onClick={() => setShowGrantAll(false)}
                className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={grantLoading || grantSelected.size === 0}
                className="btn btn-primary disabled:opacity-50"
              >
                {grantLoading
                  ? 'Granting…'
                  : grantSelected.size === grantUsers.length && grantUsers.length > 0
                    ? `Grant WFH to All (${grantUsers.length})`
                    : `Grant WFH (${grantSelected.size})`}
              </button>
            </div>
          </form>
        </div>
      )}

      {decisionFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-md">
            <div className="border-b border-[var(--card-border)] px-5 py-3">
              <h2 className="text-base font-bold text-[var(--foreground)]">
                {decisionFor.action === 'APPROVED' ? 'Approve' : 'Reject'} WFH for {decisionFor.request.user?.name}?
              </h2>
            </div>
            <div className="space-y-3 p-5">
              <div className="text-sm text-[var(--gray-500)]">
                {formatDate(decisionFor.request.startDate)} → {formatDate(decisionFor.request.endDate)} ({daysBetween(decisionFor.request.startDate, decisionFor.request.endDate)} day(s))
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Notes (optional)</label>
                <textarea
                  rows={3}
                  value={decisionNote}
                  onChange={e => setDecisionNote(e.target.value)}
                  className="form-input w-full"
                  placeholder="Add a note for the employee…"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--card-border)] p-4">
              <button
                onClick={() => setDecisionFor(null)}
                className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
              >
                Cancel
              </button>
              <button
                onClick={submitDecision}
                className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${decisionFor.action === 'APPROVED' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
              >
                {decisionFor.action === 'APPROVED' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
