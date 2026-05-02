'use client'

import { useState, useEffect } from 'react'
import { Check, X } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import PageHeader from '@/components/PageHeader'

const ROLE_LABELS = { admin: 'Admin', 'sub-admin': 'Sub-Admin', bdm: 'BDM', team_leader: 'Team Leader', team_member: 'Team Member' }

const STATUS_COLORS = {
  PENDING: 'badge-warning',
  APPROVED: 'badge-success',
  REJECTED: 'badge-danger',
}

export default function ProfileRequestsPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('PENDING')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [rejectingId, setRejectingId] = useState(null)
  const [rejectionNote, setRejectionNote] = useState('')
  const [processing, setProcessing] = useState(null)
  const toast = useToast()

  async function fetchRequests() {
    const params = new URLSearchParams()
    if (filter) params.set('status', filter)
    params.set('page', String(page))
    params.set('limit', '10')
    const res = await fetch(`/api/profile-requests?${params}`)
    const data = await res.json()
    setRequests(data.requests || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  useEffect(() => { fetchRequests() }, [filter, page])
  useEffect(() => { setPage(1) }, [filter])

  async function handleAction(id, action) {
    setProcessing(id)
    const body = { action }
    if (action === 'reject') body.rejectionNote = rejectionNote

    const res = await fetch(`/api/profile-requests/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (res.ok) {
      toast.success(action === 'approve' ? 'Request approved — profile updated' : 'Request rejected')
      setRejectingId(null)
      setRejectionNote('')
      fetchRequests()
    } else {
      const data = await res.json()
      toast.error(data.error || 'Failed to process request')
    }
    setProcessing(null)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-40 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
        <SkeletonTable rows={5} cols={5} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'HR', 'Profile Requests']} title="Profile Requests" />

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {['', 'PENDING', 'APPROVED', 'REJECTED'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === s ? 'bg-[var(--primary)] text-white' : 'bg-[var(--card-bg)] text-[var(--menu-text)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] border border-[var(--card-border)]'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto card">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">User</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Role</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Requested Changes</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Submitted</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Status</th>
              <th className="px-4 py-3 text-right font-semibold text-[var(--gray-500)] whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map(r => (
              <tr key={r.id} className="table-row">
                <td className="px-4 py-3">
                  <p className="font-medium text-[var(--foreground)]">{r.user?.name}</p>
                  <p className="text-xs text-[var(--gray-500)]">{r.user?.email}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-[var(--background)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)]">
                    {ROLE_LABELS[r.user?.role] || r.user?.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="space-y-0.5 text-xs">
                    {r.requestedName && (
                      <p><span className="text-[var(--gray-500)]">Name:</span> <span className="text-[var(--foreground)]">{r.user?.name}</span> <span className="text-[var(--gray-500)]">&rarr;</span> <span className="font-medium text-[var(--foreground)]">{r.requestedName}</span></p>
                    )}
                    {r.requestedEmail && (
                      <p><span className="text-[var(--gray-500)]">Email:</span> <span className="text-[var(--foreground)]">{r.user?.email}</span> <span className="text-[var(--gray-500)]">&rarr;</span> <span className="font-medium text-[var(--foreground)]">{r.requestedEmail}</span></p>
                    )}
                    {r.requestedPhone !== null && r.requestedPhone !== undefined && (
                      <p><span className="text-[var(--gray-500)]">Phone:</span> <span className="text-[var(--foreground)]">{r.user?.phone || '—'}</span> <span className="text-[var(--gray-500)]">&rarr;</span> <span className="font-medium text-[var(--foreground)]">{r.requestedPhone || '(remove)'}</span></p>
                    )}
                    {r.requestedProfilePicture && (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[var(--gray-500)]">Picture:</span>
                        {r.user?.profilePicture ? (
                          <img src={r.user.profilePicture} alt="Current" className="h-6 w-6 rounded-full object-cover" />
                        ) : (
                          <span className="text-[var(--foreground)]">None</span>
                        )}
                        <span className="text-[var(--gray-500)]">&rarr;</span>
                        <img src={r.requestedProfilePicture} alt="Requested" className="h-6 w-6 rounded-full object-cover border border-[var(--card-border)] dark:border-[var(--card-border)]" />
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-[var(--gray-500)]">{new Date(r.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${STATUS_COLORS[r.status]}`}>
                    {r.status}
                  </span>
                  {r.rejectionNote && (
                    <p className="mt-1 text-xs text-red-500 dark:text-red-400">{r.rejectionNote}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'PENDING' && (
                    <div className="flex justify-end gap-1">
                      {rejectingId === r.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            placeholder="Reason (optional)"
                            value={rejectionNote}
                            onChange={e => setRejectionNote(e.target.value)}
                            className="w-40 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] px-2 py-1 text-xs outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                          />
                          <button
                            onClick={() => handleAction(r.id, 'reject')}
                            disabled={processing === r.id}
                            className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => { setRejectingId(null); setRejectionNote('') }}
                            className="rounded-lg bg-[var(--background)] px-2.5 py-1 text-xs font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleAction(r.id, 'approve')}
                            disabled={processing === r.id}
                            className="flex items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                          >
                            <Check size={13} /> Approve
                          </button>
                          <button
                            onClick={() => setRejectingId(r.id)}
                            className="flex items-center gap-1 rounded-lg bg-red-50 dark:bg-red-900 px-2.5 py-1.5 text-xs font-medium text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-800"
                          >
                            <X size={13} /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-[var(--gray-500)]">No profile requests found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
