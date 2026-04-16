'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Upload, Search, Pencil, Trash2 } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import GstFilingFormModal from '@/components/gst-filings/GstFilingFormModal'
import GstFilingImportModal from '@/components/gst-filings/GstFilingImportModal'

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  FILED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  OVERDUE: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  SKIPPED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

const STATUS_ROW_TINT = {
  PENDING: 'bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-950/30 dark:hover:bg-amber-950/50',
  FILED:   'bg-green-50/70 hover:bg-green-50 dark:bg-green-950/30 dark:hover:bg-green-950/50',
  OVERDUE: 'bg-red-50/70 hover:bg-red-50 dark:bg-red-950/30 dark:hover:bg-red-950/50',
  SKIPPED: 'bg-slate-50/70 hover:bg-slate-100 dark:bg-slate-900/40 dark:hover:bg-slate-900/60',
}

const STATUSES = ['', 'PENDING', 'FILED', 'OVERDUE', 'SKIPPED']

function formatMonth(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB')
}

export default function AccountingClientsPage() {
  const [filings, setFilings] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [monthFilter, setMonthFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showFilingForm, setShowFilingForm] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [editing, setEditing] = useState(null)
  const toast = useToast()

  const fetchFilings = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      if (monthFilter) params.set('month', monthFilter)
      const res = await fetch(`/api/gst-filings?${params}`)
      const data = await res.json()
      // Filter to only accounting client filings
      const acFilings = (data.filings || []).filter(f => f.accountingClientId)
      setFilings(acFilings)
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, monthFilter])

  useEffect(() => { fetchFilings() }, [fetchFilings])
  useEffect(() => { setPage(1) }, [search, statusFilter, monthFilter])

  async function handleDelete(id) {
    if (!confirm('Delete this filing entry?')) return
    const res = await fetch(`/api/gst-filings/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Filing entry deleted')
      fetchFilings()
    } else {
      toast.error('Failed to delete')
    }
  }

  function handleEdit(filing) {
    setEditing(filing)
    setShowFilingForm(true)
  }

  function handleAdd() {
    setEditing(null)
    setShowFilingForm(true)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
            Home &gt; Accounting Tasks &gt; Accounting Client
          </p>
          <h1 className="text-xl font-bold text-[var(--foreground)] mt-1">Accounting Clients</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
          >
            <Upload size={15} /> Import Excel
          </button>
          <button onClick={handleAdd} className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Add Entry
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3">
        <div className="relative w-full max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            placeholder="Search client / GST / mobile..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9"
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-input w-full">
          {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
        </select>
        <input
          type="month"
          value={monthFilter}
          onChange={e => setMonthFilter(e.target.value)}
          className="form-input w-full"
          placeholder="Filter by month"
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Client Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Firm Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">GST No.</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Mobile No.</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Month</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Due Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 9 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No filing entries yet. Click <strong>Add Entry</strong> or <strong>Import Excel</strong> to get started.
                  </td>
                </tr>
              ) : (
                filings.map(f => (
                  <tr key={f.id} className={`table-row ${STATUS_ROW_TINT[f.status] || ''}`}>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{f.clientName}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.firmName || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)] font-mono text-xs">{f.gstNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.mobileNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatMonth(f.month)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.dueDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[f.status] || ''}`}>
                        {f.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.filedDate)}</td>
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

      <GstFilingFormModal
        open={showFilingForm}
        onClose={() => setShowFilingForm(false)}
        filingType="GSTR1"
        editing={editing}
        onSaved={() => {
          fetchFilings()
          toast.success(editing ? 'Filing updated' : 'Filing created')
        }}
        useAccountingClients
      />

      <GstFilingImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        filingType="GSTR1"
        onImported={(result) => {
          fetchFilings()
          toast.success(`Imported ${result.imported} entries (${result.skipped || 0} skipped)`)
        }}
      />
    </div>
  )
}
