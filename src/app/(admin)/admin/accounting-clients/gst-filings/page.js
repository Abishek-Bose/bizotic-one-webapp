'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'

const FILING_TYPES = ['GSTR1', 'GSTR1_QRMP', 'GSTR3B', 'GSTR3B_QRMP', 'GST_COMPOSITION', 'GSTR9', 'GSTR9C', 'TDS_GST']
const STATUSES = ['PENDING', 'FILED', 'OVERDUE', 'SKIPPED']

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

function formatMonth(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB')
}

export default function AccountingGstFilingsPage() {
  const [filings, setFilings] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [monthFilter, setMonthFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [clients, setClients] = useState([])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const fetchFilings = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (typeFilter) params.set('type', typeFilter)
    if (statusFilter) params.set('status', statusFilter)
    if (monthFilter) params.set('month', monthFilter)
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('limit', '50')
    params.set('accountingOnly', 'true')
    const res = await fetch(`/api/gst-filings?${params}`)
    const data = await res.json()
    // Filter to only accounting client filings on the frontend
    const all = data.filings || []
    const acFilings = all.filter(f => f.accountingClientId)
    setFilings(acFilings)
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }, [typeFilter, statusFilter, monthFilter, search, page])

  const fetchClients = useCallback(async () => {
    const res = await fetch('/api/accounting-clients?limit=200')
    const data = await res.json()
    setClients(data.clients || [])
  }, [])

  useEffect(() => { fetchFilings() }, [fetchFilings])
  useEffect(() => { fetchClients() }, [fetchClients])
  useEffect(() => { setPage(1) }, [search, typeFilter, statusFilter, monthFilter])

  function handleAdd() { setEditing(null); setShowForm(true) }
  function handleEdit(f) { setEditing(f); setShowForm(true) }

  async function handleDelete(f) {
    if (!confirm(`Delete filing for "${f.clientName}"?`)) return
    const res = await fetch(`/api/gst-filings/${f.id}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Failed to delete'); return }
    toast.success('Filing deleted')
    fetchFilings()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const fd = new FormData(e.target)
    const acClientId = fd.get('accountingClientId')
    const acClient = clients.find(c => c.id === acClientId)

    const body = {
      filingType: fd.get('filingType'),
      accountingClientId: acClientId || null,
      clientName: acClient?.clientName || fd.get('clientName'),
      firmName: acClient?.gstDetail?.firmName || fd.get('firmName') || null,
      gstNo: acClient?.gstin || fd.get('gstNo') || null,
      mobileNo: acClient?.phone || fd.get('mobileNo') || null,
      month: fd.get('month'),
      dueDate: fd.get('dueDate'),
      status: fd.get('status') || 'PENDING',
      filedDate: fd.get('filedDate') || null,
      notes: fd.get('notes') || null,
    }

    const url = editing ? `/api/gst-filings/${editing.id}` : '/api/gst-filings'
    const method = editing ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const data = await res.json()
      toast.error(data.error || 'Failed to save')
      setSaving(false)
      return
    }

    toast.success(editing ? 'Filing updated' : 'Filing created')
    setShowForm(false)
    fetchFilings()
    setSaving(false)
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
          Home &gt; Accounting Tasks &gt; Accounting Client &gt; GST Filings
        </p>
        <h1 className="text-xl font-bold mt-1" style={{ color: 'var(--foreground)' }}>
          Accounting Client GST Filings
        </h1>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input placeholder="Search client, firm, GST no..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-1.5 pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)]" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-1.5 px-3 text-sm outline-none">
          <option value="">All Types</option>
          {FILING_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-1.5 px-3 text-sm outline-none">
          <option value="">All Status</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="month" value={monthFilter} onChange={e => setMonthFilter(e.target.value)}
          className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-1.5 px-3 text-sm outline-none" />
        <button onClick={handleAdd} className="flex items-center gap-2 btn btn-primary ml-auto">
          <Plus size={16} /> Add Filing
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase">Client</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase">Firm</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase">GST No</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase">Month</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase">Due Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase">Filed Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-[var(--gray-500)] uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, r) => (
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
                    No GST filings found for accounting clients.
                  </td>
                </tr>
              ) : (
                filings.map(f => (
                  <tr key={f.id} className={`transition-colors border-b border-[var(--table-border)] ${STATUS_ROW_TINT[f.status] || ''}`}>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{f.clientName}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.firmName || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-[var(--background)] px-2 py-0.5 text-xs font-medium text-[var(--foreground)]">
                        {f.filingType?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)] font-mono text-xs">{f.gstNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatMonth(f.month)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.dueDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_BADGE[f.status] || ''}`}>{f.status}</span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.filedDate)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => handleEdit(f)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)]" title="Edit">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => handleDelete(f)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600" title="Delete">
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
        {totalPages > 1 && (
          <div className="border-t border-[var(--card-border)] p-3">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="card w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-[var(--card-border)]">
              <h2 className="text-lg font-bold text-[var(--foreground)]">
                {editing ? 'Edit GST Filing' : 'Add GST Filing'}
              </h2>
              <button onClick={() => setShowForm(false)} className="text-[var(--gray-500)] hover:text-[var(--foreground)]">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Accounting Client *</label>
                <select name="accountingClientId" defaultValue={editing?.accountingClientId || ''} required
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                  <option value="">Select Client</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Filing Type *</label>
                  <select name="filingType" defaultValue={editing?.filingType || ''} required
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                    <option value="">Select</option>
                    {FILING_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Status</label>
                  <select name="status" defaultValue={editing?.status || 'PENDING'}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Month *</label>
                  <input type="month" name="month" required
                    defaultValue={editing?.month ? new Date(editing.month).toISOString().slice(0, 7) : ''}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Due Date *</label>
                  <input type="date" name="dueDate" required
                    defaultValue={editing?.dueDate ? new Date(editing.dueDate).toISOString().slice(0, 10) : ''}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Filed Date</label>
                <input type="date" name="filedDate"
                  defaultValue={editing?.filedDate ? new Date(editing.filedDate).toISOString().slice(0, 10) : ''}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Notes</label>
                <textarea name="notes" rows={2} defaultValue={editing?.notes || ''}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn btn-primary">
                  {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
