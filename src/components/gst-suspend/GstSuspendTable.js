'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import GstSuspendFormModal from './GstSuspendFormModal'

const STATUS_LABEL = {
  SUSPEND: 'Suspend',
  BY_DEPARTMENT: 'By Department',
}

const STATUS_BADGE = {
  SUSPEND: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  BY_DEPARTMENT: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
}

const STATUS_ROW_TINT = {
  SUSPEND: 'bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-950/30 dark:hover:bg-amber-950/50',
  BY_DEPARTMENT: 'bg-red-50/70 hover:bg-red-50 dark:bg-red-950/30 dark:hover:bg-red-950/50',
}

const STATUSES = ['', 'SUSPEND', 'BY_DEPARTMENT']

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB')
}

export default function GstSuspendTable({ title = 'GST Suspend' }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const toast = useToast()

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '50',
      })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      const res = await fetch(`/api/gst-suspend?${params}`)
      const data = await res.json()
      setEntries(data.entries || [])
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchEntries() }, [fetchEntries])
  useEffect(() => { setPage(1) }, [search, statusFilter])

  async function handleDelete(id) {
    if (!confirm('Delete this suspend entry?')) return
    const res = await fetch(`/api/gst-suspend/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Suspend entry deleted')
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
            placeholder="Search client / GST / mobile..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9"
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-input">
          {STATUSES.map(s => <option key={s} value={s}>{s ? STATUS_LABEL[s] : 'All Statuses'}</option>)}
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
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Suspended Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 8 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No suspend entries yet. Click <strong>Add Entry</strong> to get started.
                  </td>
                </tr>
              ) : (
                entries.map(f => (
                  <tr key={f.id} className={`table-row ${STATUS_ROW_TINT[f.status] || ''}`}>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{f.clientName}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.firmName || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)] font-mono text-xs">{f.gstNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.mobileNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.date)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.suspendedDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[f.status] || ''}`}>
                        {STATUS_LABEL[f.status] || f.status}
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

      <GstSuspendFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        editing={editing}
        onSaved={() => { fetchEntries(); toast.success(editing ? 'Entry updated' : 'Entry created') }}
      />
    </div>
  )
}
