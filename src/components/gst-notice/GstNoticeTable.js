'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Plus, Search, Pencil, Trash2, Sparkles, X } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import GstNoticeFormModal from './GstNoticeFormModal'
import PageHeader from '@/components/PageHeader'
import AiAssistModal from '@/components/ai/AiAssistModal'
import ConfirmDialog from '@/components/ConfirmDialog'

const ACTION_LABEL = {
  SUBMITTED: 'Submitted',
  REPLY: 'Reply',
  IS_DEPARTMENT: 'Is Department',
  NOTICE: 'Notice',
  HEARING: 'Hearing',
  DROP: 'Drop',
  OTHER: 'Other',
}

const ACTION_BADGE = {
  SUBMITTED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  REPLY: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  IS_DEPARTMENT: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300',
  NOTICE: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  HEARING: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  DROP: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  OTHER: 'bg-pink-100 text-pink-700 dark:bg-pink-900 dark:text-pink-300',
}

const ACTIONS = ['', 'SUBMITTED', 'REPLY', 'IS_DEPARTMENT', 'NOTICE', 'HEARING', 'DROP', 'OTHER']

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
}

export default function GstNoticeTable({ title = 'GST Notice', readOnly = false }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  // Sprint 4 PR 2: read ?clientId from the URL so the client detail panel's
  // "GST Notices" card can deep-link into a pre-filtered view. Mirror the
  // filter into the API request and surface a dismissible pill explaining
  // what's filtered. Clearing the pill removes the param via router.replace.
  const clientIdFilter = searchParams.get('clientId') || ''
  const [filteredClientName, setFilteredClientName] = useState('')

  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [aiNotice, setAiNotice] = useState(null)
  const toast = useToast()

  const yearOptions = useMemo(() => {
    const opts = []
    for (let y = 2017; y <= 2050; y++) opts.push(y)
    return opts
  }, [])

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '50',
      })
      if (search) params.set('search', search)
      if (actionFilter) params.set('action', actionFilter)
      if (yearFilter) params.set('year', yearFilter)
      if (clientIdFilter) params.set('clientId', clientIdFilter)
      const res = await fetch(`/api/gst-notice?${params}`)
      const data = await res.json()
      const list = data.entries || []
      setEntries(list)
      setTotalPages(data.totalPages || 1)
      // Surface a readable client name in the filter pill. The list rows
      // already carry { client: { clientName } } for any matching entry.
      if (clientIdFilter && list.length > 0) {
        setFilteredClientName(list[0].client?.clientName || list[0].clientName || '')
      } else if (!clientIdFilter) {
        setFilteredClientName('')
      }
    } finally {
      setLoading(false)
    }
  }, [page, search, actionFilter, yearFilter, clientIdFilter])

  useEffect(() => { fetchEntries() }, [fetchEntries])
  useEffect(() => { setPage(1) }, [search, actionFilter, yearFilter, clientIdFilter])

  function clearClientFilter() {
    // Strip ?clientId from the URL; everything else (search, year, action)
    // is local state and stays put.
    const sp = new URLSearchParams(searchParams.toString())
    sp.delete('clientId')
    const qs = sp.toString()
    router.replace(qs ? `?${qs}` : '?', { scroll: false })
  }

  function handleDelete(id) { setConfirmDeleteId(id) }
  async function confirmDeleteNotice() {
    if (!confirmDeleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/gst-notice/${confirmDeleteId}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Notice entry deleted')
        setConfirmDeleteId(null)
        fetchEntries()
      } else {
        toast.error('Failed to delete')
      }
    } finally {
      setDeleting(false)
    }
  }

  function handleEdit(entry) {
    setEditing(entry)
    setShowForm(true)
  }

  function handleAdd() {
    setEditing(null)
    setShowForm(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Accounting', 'GST Notice']} title={title}>
        {!readOnly && (
          <button onClick={handleAdd} className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Add Entry
          </button>
        )}
      </PageHeader>

      {clientIdFilter && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-(--card-border) bg-primary-light px-4 py-2 text-sm">
          <span className="text-foreground">
            Showing notices for <strong>{filteredClientName || 'this client'}</strong>
          </span>
          <button
            type="button"
            onClick={clearClientFilter}
            className="flex cursor-pointer items-center gap-1 text-(--gray-500) hover:text-foreground"
          >
            <X size={14} /> Clear filter
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            placeholder="Search client / GST / mobile / type..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9"
          />
        </div>
        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="form-input w-32! flex-none">
          <option value="">All Years</option>
          {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={actionFilter} onChange={e => setActionFilter(e.target.value)} className="form-input w-44! flex-none">
          {ACTIONS.map(a => <option key={a} value={a}>{a ? ACTION_LABEL[a] : 'All Actions'}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left">Client Name</th>
                <th className="px-4 py-3 text-left">Firm Name</th>
                <th className="px-4 py-3 text-left">GST No.</th>
                <th className="px-4 py-3 text-left">Mobile No.</th>
                <th className="px-4 py-3 text-left">Year</th>
                <th className="px-4 py-3 text-left">Month</th>
                <th className="px-4 py-3 text-left">Notice Date</th>
                <th className="px-4 py-3 text-left">Notice Type</th>
                <th className="px-4 py-3 text-left">Last Date of Reply</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-right">Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 11 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No notice entries yet. Click <strong>Add Entry</strong> to get started.
                  </td>
                </tr>
              ) : (
                entries.map(f => (
                  <tr key={f.id} className="table-row">
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{f.clientName}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.firmName || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)] font-mono text-xs">{f.gstNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.mobileNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.year}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.month || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.noticeDate)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.noticeType || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.lastReplyDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ACTION_BADGE[f.action] || ''}`}>
                        {f.action === 'OTHER' && f.actionOther ? f.actionOther : (ACTION_LABEL[f.action] || f.action)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setAiNotice(f)} title="AI summary & draft reply" className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]">
                          <Sparkles size={15} />
                        </button>
                        {!readOnly && (
                          <>
                            <button onClick={() => handleEdit(f)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]">
                              <Pencil size={15} />
                            </button>
                            <button onClick={() => handleDelete(f.id)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950">
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <GstNoticeFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        editing={editing}
        onSaved={() => { fetchEntries(); toast.success(editing ? 'Entry updated' : 'Entry created') }}
      />

      <AiAssistModal
        open={!!aiNotice}
        onClose={() => setAiNotice(null)}
        title="AI summary & draft reply"
        endpoint="/api/ai/notice-summary"
        payload={aiNotice ? { noticeId: aiNotice.id } : {}}
        feature="notice-summary"
        saveEntity={aiNotice ? { entityType: 'gstNotice', entityId: aiNotice.id } : undefined}
      />

      <ConfirmDialog
        open={!!confirmDeleteId}
        title="Delete notice entry"
        message="Delete this GST notice entry? This cannot be undone."
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDeleteNotice}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  )
}
