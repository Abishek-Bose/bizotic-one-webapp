'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import GstNoticeFormModal from './GstNoticeFormModal'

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
  return new Date(d).toLocaleDateString('en-GB')
}

export default function GstNoticeTable({ title = 'GST Notice' }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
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
      const res = await fetch(`/api/gst-notice?${params}`)
      const data = await res.json()
      setEntries(data.entries || [])
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }, [page, search, actionFilter, yearFilter])

  useEffect(() => { fetchEntries() }, [fetchEntries])
  useEffect(() => { setPage(1) }, [search, actionFilter, yearFilter])

  async function handleDelete(id) {
    if (!confirm('Delete this notice entry?')) return
    const res = await fetch(`/api/gst-notice/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Notice entry deleted')
      fetchEntries()
    } else {
      toast.error('Failed to delete')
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-[var(--foreground)]">{title}</h1>
        <button onClick={handleAdd} className="flex items-center gap-2 btn btn-primary">
          <Plus size={16} /> Add Entry
        </button>
      </div>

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
        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="form-input">
          <option value="">All Years</option>
          {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={actionFilter} onChange={e => setActionFilter(e.target.value)} className="form-input">
          {ACTIONS.map(a => <option key={a} value={a}>{a ? ACTION_LABEL[a] : 'All Actions'}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Client Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Firm Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">GST No.</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Mobile No.</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Year</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Month</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Notice Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Notice Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Last Date of Reply</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Action</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Edit</th>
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
                        <button onClick={() => handleEdit(f)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => handleDelete(f.id)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950">
                          <Trash2 size={14} />
                        </button>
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
    </div>
  )
}
