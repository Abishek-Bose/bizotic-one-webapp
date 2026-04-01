'use client'

import { useState, useEffect } from 'react'
import { Check, X } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'

const ROLE_LABELS = { admin: 'Admin', bdm: 'BDM', team_leader: 'Team Leader', team_member: 'Team Member' }

const STATUS_COLORS = {
  PENDING: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  APPROVED: 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300',
  REJECTED: 'bg-red-50 text-red-600 dark:bg-red-900 dark:text-red-300',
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
        <div className="h-6 w-40 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <SkeletonTable rows={5} cols={5} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Profile Requests</h1>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {['', 'PENDING', 'APPROVED', 'REJECTED'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === s ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">User</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Role</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Requested Changes</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Submitted</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Status</th>
              <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map(r => (
              <tr key={r.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{r.user?.name}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{r.user?.email}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    {ROLE_LABELS[r.user?.role] || r.user?.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="space-y-0.5 text-xs">
                    {r.requestedName && (
                      <p><span className="text-zinc-400 dark:text-zinc-500">Name:</span> <span className="text-zinc-700 dark:text-zinc-300">{r.user?.name}</span> <span className="text-zinc-400 dark:text-zinc-500">&rarr;</span> <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.requestedName}</span></p>
                    )}
                    {r.requestedEmail && (
                      <p><span className="text-zinc-400 dark:text-zinc-500">Email:</span> <span className="text-zinc-700 dark:text-zinc-300">{r.user?.email}</span> <span className="text-zinc-400 dark:text-zinc-500">&rarr;</span> <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.requestedEmail}</span></p>
                    )}
                    {r.requestedPhone !== null && r.requestedPhone !== undefined && (
                      <p><span className="text-zinc-400 dark:text-zinc-500">Phone:</span> <span className="text-zinc-700 dark:text-zinc-300">{r.user?.phone || '—'}</span> <span className="text-zinc-400 dark:text-zinc-500">&rarr;</span> <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.requestedPhone || '(remove)'}</span></p>
                    )}
                    {r.requestedProfilePicture && (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-zinc-400 dark:text-zinc-500">Picture:</span>
                        {r.user?.profilePicture ? (
                          <img src={r.user.profilePicture} alt="Current" className="h-6 w-6 rounded-full object-cover" />
                        ) : (
                          <span className="text-zinc-700 dark:text-zinc-300">None</span>
                        )}
                        <span className="text-zinc-400 dark:text-zinc-500">&rarr;</span>
                        <img src={r.requestedProfilePicture} alt="Requested" className="h-6 w-6 rounded-full object-cover border border-zinc-300 dark:border-zinc-600" />
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">{new Date(r.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[r.status]}`}>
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
                            className="w-40 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-2 py-1 text-xs outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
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
                            className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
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
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No profile requests found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
