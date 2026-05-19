'use client'

import { useState, useEffect, useCallback, useId } from 'react'
import { Plus, Search, Pencil, Trash2, X, RefreshCw } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'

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
  return new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
}

// Indian financial year runs Apr → Mar. Build a short list of recent FYs as "YYYY-YY".
function buildFyOptions() {
  const now = new Date()
  const m = now.getMonth() + 1
  const y = now.getFullYear()
  const currentStart = m >= 4 ? y : y - 1
  const out = []
  for (let i = 0; i < 4; i++) {
    const s = currentStart - i
    out.push(`${s}-${String(s + 1).slice(2)}`)
  }
  return out
}
function fyForMonth(d) {
  if (!d) return buildFyOptions()[0]
  const dt = new Date(d)
  const m = dt.getMonth() + 1
  const y = dt.getFullYear()
  const s = m >= 4 ? y : y - 1
  return `${s}-${String(s + 1).slice(2)}`
}

export default function AccountingGstFilingsPage() {
  const [filings, setFilings] = useState([])
  const fieldId = useId()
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
  const [showSync, setShowSync] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState(null)
  const [syncClientId, setSyncClientId] = useState('')
  const [syncFy, setSyncFy] = useState(buildFyOptions()[0])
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
    setFilings(data.filings || [])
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

  function openSync(filing) {
    setSyncResult(null)
    setSyncClientId(filing?.accountingClientId || '')
    setSyncFy(filing?.month ? fyForMonth(filing.month) : buildFyOptions()[0])
    setShowSync(true)
  }

  async function handleSync(e) {
    e.preventDefault()
    if (!syncClientId) { toast.error('Select a client'); return }
    setSyncing(true)
    setSyncResult(null)
    const res = await fetch('/api/gst-filings/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountingClientId: syncClientId, fy: syncFy }),
    })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || 'Sync failed')
      setSyncing(false)
      return
    }
    setSyncResult(data)
    toast.success(`Synced: ${data.updated?.length || 0} updated, ${data.unmatched?.length || 0} unmatched`)
    fetchFilings()
    setSyncing(false)
  }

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
      <PageHeader
        breadcrumb={['Home', 'Accounting Tasks', { label: 'Accounting Client', href: '/admin/accounting-clients' }, 'GST Filings']}
        title="Accounting Client GST Filings"
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input placeholder="Search client, firm, GST no..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full form-input pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)]" />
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
        <div className="flex items-center gap-2 ml-auto">
          <button onClick={() => openSync(null)} className="flex items-center gap-2 btn btn-secondary" title="Sync filed status from GST portal">
            <RefreshCw size={16} /> Sync from Portal
          </button>
          <button onClick={handleAdd} className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Add Filing
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left">Client</th>
                <th className="px-4 py-3 text-left">Firm</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">GST No</th>
                <th className="px-4 py-3 text-left">Month</th>
                <th className="px-4 py-3 text-left">Due Date</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Filed Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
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
                        <button onClick={() => openSync(f)} disabled={!f.accountingClientId} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] disabled:opacity-40 disabled:cursor-not-allowed" title="Sync from GST portal">
                          <RefreshCw size={14} />
                        </button>
                        <button onClick={() => handleEdit(f)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)]" title="Edit">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => handleDelete(f)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400" title="Delete">
                          <Trash2 size={15} />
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

      {/* Sync Modal */}
      {showSync && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="card w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-[var(--card-border)]">
              <h2 className="text-lg font-bold text-[var(--foreground)]">Sync from GST Portal</h2>
              <button onClick={() => setShowSync(false)} className="text-[var(--gray-500)] hover:text-[var(--foreground)]">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSync} className="p-4 space-y-4">
              <div>
                <label htmlFor={`${fieldId}-syncClientId`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Accounting Client *</label>
                <select id={`${fieldId}-syncClientId`} value={syncClientId} onChange={e => setSyncClientId(e.target.value)} required
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                  <option value="">Select Client</option>
                  {clients.filter(c => c.gstin).map(c => (
                    <option key={c.id} value={c.id}>{c.clientName} — {c.gstin}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-[var(--gray-500)]">Only clients with a GSTIN are shown.</p>
              </div>
              <div>
                <label htmlFor={`${fieldId}-syncFy`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Financial Year *</label>
                <select id={`${fieldId}-syncFy`} value={syncFy} onChange={e => setSyncFy(e.target.value)} required
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                  {buildFyOptions().map(fy => <option key={fy} value={fy}>{fy}</option>)}
                </select>
              </div>

              {syncResult && (
                <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-3 text-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--foreground)]">Result</span>
                    <span className="text-xs text-[var(--gray-500)]">GSTIN {syncResult.gstin} · FY {syncResult.fy}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded bg-green-50 dark:bg-green-950/40 p-2">
                      <div className="font-semibold text-green-700 dark:text-green-300">{syncResult.updated?.length || 0}</div>
                      <div className="text-[var(--gray-500)]">Updated</div>
                    </div>
                    <div className="rounded bg-amber-50 dark:bg-amber-950/40 p-2">
                      <div className="font-semibold text-amber-700 dark:text-amber-300">{syncResult.unmatched?.length || 0}</div>
                      <div className="text-[var(--gray-500)]">Unmatched</div>
                    </div>
                    <div className="rounded bg-slate-50 dark:bg-slate-900/40 p-2">
                      <div className="font-semibold text-slate-700 dark:text-slate-300">{syncResult.skipped?.length || 0}</div>
                      <div className="text-[var(--gray-500)]">Skipped</div>
                    </div>
                  </div>
                  {syncResult.unmatched?.length > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-[var(--gray-500)] hover:text-[var(--foreground)]">
                        Filed on portal but not in your tracker ({syncResult.unmatched.length})
                      </summary>
                      <ul className="mt-2 space-y-1 pl-3">
                        {syncResult.unmatched.map((u, i) => (
                          <li key={i} className="text-[var(--gray-500)]">
                            <span className="font-mono">{u.filingType}</span> · {u.ret_prd} · filed {u.dof} · ARN {u.arn}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowSync(false)} className="btn btn-secondary">Close</button>
                <button type="submit" disabled={syncing} className="btn btn-primary flex items-center gap-2">
                  <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
                  {syncing ? 'Syncing...' : 'Sync Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                <label htmlFor={`${fieldId}-accountingClientId`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Accounting Client *</label>
                <select id={`${fieldId}-accountingClientId`} name="accountingClientId" defaultValue={editing?.accountingClientId || ''} required
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                  <option value="">Select Client</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor={`${fieldId}-filingType`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Filing Type *</label>
                  <select id={`${fieldId}-filingType`} name="filingType" defaultValue={editing?.filingType || ''} required
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                    <option value="">Select</option>
                    {FILING_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${fieldId}-status`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Status</label>
                  <select id={`${fieldId}-status`} name="status" defaultValue={editing?.status || 'PENDING'}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor={`${fieldId}-month`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Month *</label>
                  <input id={`${fieldId}-month`} type="month" name="month" required
                    defaultValue={editing?.month ? new Date(editing.month).toISOString().slice(0, 7) : ''}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Due Date *</label>
                  <DateInput name="dueDate" required
                    defaultValue={editing?.dueDate ? new Date(editing.dueDate).toISOString().slice(0, 10) : ''}
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Filed Date</label>
                <DateInput name="filedDate"
                  defaultValue={editing?.filedDate ? new Date(editing.filedDate).toISOString().slice(0, 10) : ''}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
              </div>
              <div>
                <label htmlFor={`${fieldId}-notes`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Notes</label>
                <textarea id={`${fieldId}-notes`} name="notes" rows={2} defaultValue={editing?.notes || ''}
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
