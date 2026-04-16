'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, CheckCircle2, XCircle, Ban } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import WfhRequestApplyModal from './WfhRequestApplyModal'
import WfhTodayList from './WfhTodayList'

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  APPROVED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  CANCELLED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

const STATUSES = ['', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB')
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

  function openDecision(request, action) {
    setDecisionFor({ request, action })
    setDecisionNote('')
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-[var(--foreground)]">{title}</h1>
        {!isAdmin && (
          <button onClick={() => setShowApply(true)} className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Request WFH
          </button>
        )}
      </div>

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
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-input">
          {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                {isAdmin && <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Employee</th>}
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">From</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">To</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Days</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Reason</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Reviewed By</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Actions</th>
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
                        ) : (
                          <span className="text-xs text-[var(--gray-500)]">—</span>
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
