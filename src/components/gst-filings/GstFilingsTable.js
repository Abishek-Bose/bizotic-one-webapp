'use client'

import { useState, useEffect, useCallback, useId } from 'react'
import { Plus, Upload, Search, Pencil, Trash2, RefreshCw, X, Download, CircleDot, UserCog } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import GstFilingFormModal from './GstFilingFormModal'
import GstFilingImportModal from './GstFilingImportModal'
import PageHeader from '@/components/PageHeader'
import ConfirmDialog from '@/components/ConfirmDialog'
import BulkActionBar from '@/components/BulkActionBar'

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  FILED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  OVERDUE: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  SKIPPED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

// Soft row tint per status so the table reads at a glance.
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
  return new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
}

// GSTR9 / GSTR9C are annual; derive the FY label (e.g. "2025-26") from the stored
// period (which is serialised as YYYY-04, the start of the Indian FY).
function formatFinancialYear(d) {
  if (!d) return '—'
  const date = new Date(d)
  const m = date.getMonth() // 0-indexed
  const y = date.getFullYear()
  const fyStart = m >= 3 ? y : y - 1
  return `${fyStart}-${String(fyStart + 1).slice(-2)}`
}

const ANNUAL_TYPES = new Set(['GSTR9', 'GSTR9C'])

// Distinguish the QRMP variant from the regular monthly/quarterly filing.
function filingVariant(filingType) {
  return typeof filingType === 'string' && filingType.endsWith('_QRMP') ? 'QRMP' : 'Regular'
}

// Strip the QRMP suffix to get the base GST return type label
// (e.g. "GSTR1_QRMP" → "GSTR1", "GST_COMPOSITION" → "GST COMPOSITION").
function baseGstType(filingType) {
  if (typeof filingType !== 'string') return ''
  return filingType.replace(/_QRMP$/, '').replace(/_/g, ' ')
}

const VARIANT_BADGE = {
  Regular: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  QRMP:    'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
}

const GST_TYPE_BADGE = 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'

// Indian FY runs Apr → Mar. Build recent FY labels as "YYYY-YY".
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

export default function GstFilingsTable({ filingType, title, readOnly = false }) {
  const isAnnual = ANNUAL_TYPES.has(filingType)
  const [filings, setFilings] = useState([])
  const fieldId = useId()
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [monthFilter, setMonthFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [users, setUsers] = useState([])
  const [reassigning, setReassigning] = useState(null) // filing id currently being reassigned
  const [selected, setSelected] = useState(() => new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkConfirmDelete, setBulkConfirmDelete] = useState(false)
  useEffect(() => {
    fetch('/api/users?limit=200')
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((d) => setUsers(d.users || []))
      .catch(() => {})
  }, [])
  const [showImport, setShowImport] = useState(false)
  const [editing, setEditing] = useState(null)
  const [showSync, setShowSync] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState(null)
  const [syncGstin, setSyncGstin] = useState('')
  const [syncFy, setSyncFy] = useState(buildFyOptions()[0])
  const [importingUnmatched, setImportingUnmatched] = useState(false)
  const [syncingAll, setSyncingAll] = useState(false)
  const [syncAllResult, setSyncAllResult] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [dedupingAll, setDedupingAll] = useState(false)
  const [refreshingNames, setRefreshingNames] = useState(false)
  const toast = useToast()

  const fetchFilings = useCallback(async () => {
    setLoading(true)
    try {
      // Each sidebar entry maps to a single filingType — fetch only that type
      // so e.g. "GSTR1 Filling" never bleeds into "GSTR1 (QRMP)".
      const params = new URLSearchParams({
        type: filingType,
        page: String(page),
        limit: '50',
      })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      if (monthFilter) params.set('month', monthFilter)
      const res = await fetch(`/api/gst-filings?${params}`)
      const data = await res.json()
      setFilings(data.filings || [])
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }, [filingType, page, search, statusFilter, monthFilter])

  useEffect(() => { fetchFilings() }, [fetchFilings])
  useEffect(() => { setPage(1) }, [search, statusFilter, monthFilter])

  async function reassign(filingId, userId) {
    setReassigning(filingId)
    try {
      const res = await fetch(`/api/gst-filings/${filingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedToId: userId || null }),
      })
      if (res.ok) {
        toast.success(userId ? 'Assignee updated' : 'Unassigned')
        fetchFilings()
      } else {
        const d = await res.json().catch(() => ({}))
        toast.error(d.error || 'Failed to update assignee')
      }
    } finally {
      setReassigning(null)
    }
  }

  function toggleOne(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }
  function toggleAllOnPage(allSelected) {
    setSelected((prev) => {
      const next = new Set(prev)
      const pageIds = filings.map((f) => f.id)
      if (allSelected) pageIds.forEach((id) => next.delete(id))
      else pageIds.forEach((id) => next.add(id))
      return next
    })
  }
  async function runBulk(action, value) {
    setBulkBusy(true)
    try {
      const res = await fetch('/api/gst-filings/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selected), action, value }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(data.error || 'Bulk action failed'); return }
      const n = data.updated ?? data.deleted ?? 0
      toast.success(`${n} filing${n === 1 ? '' : 's'} ${action === 'delete' ? 'deleted' : 'updated'}`)
      setSelected(new Set())
      setBulkConfirmDelete(false)
      fetchFilings()
    } finally {
      setBulkBusy(false)
    }
  }

  function handleDelete(id) { setConfirmDeleteId(id) }
  async function confirmDeleteFiling() {
    if (!confirmDeleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/gst-filings/${confirmDeleteId}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Filing entry deleted')
        setConfirmDeleteId(null)
        fetchFilings()
      } else {
        toast.error('Failed to delete')
      }
    } finally {
      setDeleting(false)
    }
  }

  function handleEdit(filing) {
    setEditing(filing)
    setShowForm(true)
  }

  function handleAdd() {
    setEditing(null)
    setShowForm(true)
  }

  function openSync(filing) {
    setSyncResult(null)
    setSyncAllResult(null)
    setSyncGstin(filing?.gstNo || '')
    setSyncFy(filing?.month ? fyForMonth(filing.month) : buildFyOptions()[0])
    setShowSync(true)
  }

  async function handleSyncAll() {
    if (!confirm(`Sync filed status from the GST portal for ALL accounting clients (FY ${syncFy})?\n\nThis can take several minutes for a large client list.`)) return
    setSyncingAll(true)
    setSyncAllResult(null)
    setSyncResult(null)
    try {
      const res = await fetch('/api/gst-filings/sync/all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fy: syncFy }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Sync All failed')
        return
      }
      setSyncAllResult(data)
      toast.success(`Synced ${data.synced}/${data.eligible} clients · ${data.totalUpdated} rows updated · ${data.totalUnmatched} unmatched`)
      fetchFilings()
    } catch {
      toast.error('Network error')
    } finally {
      setSyncingAll(false)
    }
  }

  async function handleExport() {
    setExporting(true)
    try {
      // Fetch all rows for the current filter set, ignoring pagination, then
      // build an .xlsx with the same columns the user sees on screen.
      const params = new URLSearchParams({ type: filingType, page: '1', limit: '5000' })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      if (monthFilter) params.set('month', monthFilter)
      const res = await fetch(`/api/gst-filings?${params}`)
      const data = await res.json()
      const rows = data.filings || []
      if (rows.length === 0) {
        toast.error('Nothing to export — table is empty for this filter')
        return
      }
      const XLSX = await import('xlsx')
      const sheet = XLSX.utils.json_to_sheet(rows.map(f => ({
        'Client Name': f.clientName || '',
        'Firm Name': f.firmName || '',
        'Type': filingVariant(f.filingType),
        'GST Type': baseGstType(f.filingType),
        'GST No.': f.gstNo || '',
        'Mobile No.': f.mobileNo || '',
        'Month': f.month ? new Date(f.month).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '',
        [isAnnual ? 'Year' : 'Due Date']: isAnnual
          ? formatFinancialYear(f.month)
          : (f.dueDate ? new Date(f.dueDate).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : ''),
        'Status': f.status || '',
        'Filed Date': f.filedDate ? new Date(f.filedDate).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '',
        'ARN': f.arn || '',
        'Notes': f.notes || '',
      })))
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, sheet, baseGstType(filingType).slice(0, 31) || 'Filings')
      const today = new Date().toISOString().slice(0, 10)
      XLSX.writeFile(wb, `${baseGstType(filingType).replace(/\s+/g, '_')}_${today}.xlsx`)
      toast.success(`Exported ${rows.length} row${rows.length === 1 ? '' : 's'}`)
    } catch (err) {
      toast.error(err.message || 'Export failed')
    } finally {
      setExporting(false)
    }
  }

  async function handleRefreshNames() {
    if (!confirm('Refresh client name & firm name for every GSTIN in this table from the GST portal?\n\nThis fixes rows where the client/firm column is showing the GSTIN instead of the real legal/trade name. Takes a moment per GSTIN.')) return
    setRefreshingNames(true)
    try {
      const res = await fetch('/api/gst-filings/refresh-names', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filingType }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Refresh failed')
        return
      }
      const parts = [
        `Scanned ${data.gstinsScanned} GSTIN${data.gstinsScanned === 1 ? '' : 's'}`,
        `${data.rowsUpdated} row${data.rowsUpdated === 1 ? '' : 's'} updated`,
      ]
      if (data.lookupFailed) parts.push(`${data.lookupFailed} lookup failure${data.lookupFailed === 1 ? '' : 's'}`)
      if (data.portalEmpty) parts.push(`${data.portalEmpty} portal-empty`)
      toast.success(parts.join(' · '))
      fetchFilings()
    } catch {
      toast.error('Network error')
    } finally {
      setRefreshingNames(false)
    }
  }

  async function handleDedupeAll() {
    if (!confirm('Scan the GST filings table for duplicate Regular/QRMP variant rows and merge them?\n\nThis is safe — the row with the most data is kept and missing fields are merged from the duplicates before they\'re deleted.')) return
    setDedupingAll(true)
    try {
      const res = await fetch('/api/gst-filings/dedupe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Dedupe failed')
        return
      }
      if (data.duplicateGroups === 0) {
        toast.success('No duplicates found — table is clean.')
      } else {
        toast.success(`Merged ${data.mergedCount} group${data.mergedCount === 1 ? '' : 's'}, deleted ${data.deletedCount} duplicate row${data.deletedCount === 1 ? '' : 's'}`)
        fetchFilings()
      }
    } catch {
      toast.error('Network error')
    } finally {
      setDedupingAll(false)
    }
  }

  async function handleSync(e) {
    e.preventDefault()
    const gstin = syncGstin.trim().toUpperCase()
    if (!gstin) { toast.error('Enter a GSTIN'); return }
    setSyncing(true)
    setSyncResult(null)
    const res = await fetch('/api/gst-filings/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gstin, fy: syncFy }),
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

  async function handleImportUnmatched() {
    if (!syncResult?.unmatched?.length) return
    setImportingUnmatched(true)
    const res = await fetch('/api/gst-filings/sync/create-unmatched', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gstin: syncResult.gstin, entries: syncResult.unmatched }),
    })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || 'Import failed')
      setImportingUnmatched(false)
      return
    }
    // Move successfully created rows out of `unmatched` — leave any that failed
    // so the user can see the reason.
    const createdKeys = new Set(
      (data.created || []).map(c => `${c.filingType}|${new Date(c.month).getTime()}`)
    )
    const remaining = syncResult.unmatched.filter(u => !createdKeys.has(`${u.filingType}|${new Date(u.month).getTime()}`))
    setSyncResult({
      ...syncResult,
      unmatched: remaining,
      updated: [...(syncResult.updated || []), ...(data.created || [])],
    })
    if (data.created?.length) toast.success(`Imported ${data.created.length} filing${data.created.length === 1 ? '' : 's'}`)
    if (data.failed?.length) toast.error(`${data.failed.length} could not be imported`)
    fetchFilings()
    setImportingUnmatched(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Accounting', 'GST Filings']} title={title}>
        {!readOnly && (
          <button
            onClick={handleDedupeAll}
            disabled={dedupingAll}
            className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50"
            title="Merge duplicate Regular/QRMP rows for the same GSTIN+month"
          >
            <RefreshCw size={15} className={dedupingAll ? 'animate-spin' : ''} />
            {dedupingAll ? 'Merging…' : 'Merge Duplicates'}
          </button>
        )}
        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50"
          title="Export the current view as an Excel file"
        >
          <Download size={15} />
          {exporting ? 'Exporting…' : 'Export Excel'}
        </button>
        {!readOnly && (
          <button
            onClick={() => openSync(null)}
            className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
            title="Sync filed status from GST portal"
          >
            <RefreshCw size={15} /> Sync from Portal
          </button>
        )}
        {!readOnly && (
          <button
            onClick={handleRefreshNames}
            disabled={refreshingNames}
            className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50"
            title="Refetch legal name & trade name from the GST portal for every GSTIN in this table"
          >
            <RefreshCw size={15} className={refreshingNames ? 'animate-spin' : ''} />
            {refreshingNames ? 'Refreshing…' : 'Refresh Names'}
          </button>
        )}
        {!readOnly && (
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
          >
            <Upload size={15} /> Import Excel
          </button>
        )}
        {!readOnly && (
          <button onClick={handleAdd} className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Add Entry
          </button>
        )}
      </PageHeader>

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
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-input w-40! flex-none">
          {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
        </select>
        <input
          type="month"
          value={monthFilter}
          onChange={e => setMonthFilter(e.target.value)}
          className="form-input w-44! flex-none"
          placeholder="Filter by month"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={filings.length > 0 && filings.every((f) => selected.has(f.id))}
                    onChange={(e) => toggleAllOnPage(filings.every((f) => selected.has(f.id)))}
                    className="h-4 w-4 rounded border-[var(--card-border)]"
                    aria-label="Select all on page"
                  />
                </th>
                <th className="px-4 py-3 text-left">Client Name</th>
                <th className="px-4 py-3 text-left">Firm Name</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">GST Type</th>
                <th className="px-4 py-3 text-left">GST No.</th>
                <th className="px-4 py-3 text-left">Mobile No.</th>
                <th className="px-4 py-3 text-left">Month</th>
                <th className="px-4 py-3 text-left">{isAnnual ? 'Year' : 'Due Date'}</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">ARN</th>
                <th className="px-4 py-3 text-left">Assignee</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 14 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filings.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No filing entries yet. Click <strong>Add Entry</strong> or <strong>Import Excel</strong> to get started.
                  </td>
                </tr>
              ) : (
                filings.map(f => (
                  <tr key={f.id} className={`table-row ${STATUS_ROW_TINT[f.status] || ''}`}>
                    <td className="px-4 py-3 w-10" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.has(f.id)}
                        onChange={() => toggleOne(f.id)}
                        className="h-4 w-4 rounded border-[var(--card-border)]"
                        aria-label="Select row"
                      />
                    </td>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{f.clientName}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.firmName || '—'}</td>
                    <td className="px-4 py-3">
                      {(() => {
                        const v = filingVariant(f.filingType)
                        return (
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${VARIANT_BADGE[v]}`}>
                            {v}
                          </span>
                        )
                      })()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${GST_TYPE_BADGE}`}>
                        {baseGstType(f.filingType) || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)] font-mono text-xs">{f.gstNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{f.mobileNo || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatMonth(f.month)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{isAnnual ? formatFinancialYear(f.month) : formatDate(f.dueDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[f.status] || ''}`}>
                        {f.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(f.filedDate)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)] font-mono text-xs">{f.arn || '—'}</td>
                    <td className="px-4 py-3">
                      {readOnly ? (
                        <span className="text-xs text-[var(--gray-500)]">
                          {f.assignedTo?.name || f.client?.bdm?.name || f.accountingClient?.bdm?.name || 'Unassigned'}
                        </span>
                      ) : (
                        <select
                          value={f.assignedTo?.id || ''}
                          onChange={(e) => reassign(f.id, e.target.value)}
                          disabled={reassigning === f.id}
                          className="rounded border border-[var(--card-border)] bg-[var(--card-bg)] px-1.5 py-0.5 text-xs text-[var(--foreground)] outline-none disabled:opacity-50"
                          title={!f.assignedTo && (f.client?.bdm?.name || f.accountingClient?.bdm?.name) ? `Effective: ${f.client?.bdm?.name || f.accountingClient?.bdm?.name} (from client BDM)` : ''}
                        >
                          <option value="">
                            {f.client?.bdm?.name || f.accountingClient?.bdm?.name
                              ? `↳ ${f.client?.bdm?.name || f.accountingClient?.bdm?.name}`
                              : 'Unassigned'}
                          </option>
                          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!readOnly && (
                        <div className="flex justify-end gap-1">
                          <button onClick={() => openSync(f)} disabled={!f.gstNo} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-40 disabled:cursor-not-allowed" title={f.gstNo ? 'Sync from GST portal' : 'No GST No.'}>
                            <RefreshCw size={14} />
                          </button>
                          <button onClick={() => handleEdit(f)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => handleDelete(f.id)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950">
                            <Trash2 size={15} />
                          </button>
                        </div>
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

      <BulkActionBar
        count={selected.size}
        onClear={() => setSelected(new Set())}
        actions={[
          { label: 'Mark FILED', icon: CircleDot, onClick: () => runBulk('status', 'FILED') },
          { label: 'Mark PENDING', icon: CircleDot, onClick: () => runBulk('status', 'PENDING') },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => setBulkConfirmDelete(true) },
        ]}
      >
        <span className="flex items-center gap-1.5">
          <UserCog size={14} className="text-[var(--gray-500)]" />
          <select
            defaultValue=""
            onChange={(e) => { if (e.target.value) { runBulk('reassign', e.target.value); e.target.value = '' } }}
            disabled={bulkBusy}
            className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-1.5 text-sm text-[var(--foreground)]"
          >
            <option value="">Reassign to…</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </span>
      </BulkActionBar>

      <ConfirmDialog
        open={bulkConfirmDelete}
        title="Delete filings"
        message={`Delete ${selected.size} selected filing${selected.size === 1 ? '' : 's'}? This cannot be undone.`}
        confirmLabel="Delete"
        busy={bulkBusy}
        onConfirm={() => runBulk('delete')}
        onCancel={() => setBulkConfirmDelete(false)}
      />

      <GstFilingFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        filingType={filingType}
        editing={editing}
        onSaved={() => { fetchFilings(); toast.success(editing ? 'Filing updated' : 'Filing created') }}
      />

      <GstFilingImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        filingType={filingType}
        onImported={(result) => {
          fetchFilings()
          const parts = []
          if (result.imported) parts.push(`${result.imported} created`)
          if (result.updated) parts.push(`${result.updated} updated`)
          if (result.duplicatesSkipped) parts.push(`${result.duplicatesSkipped} dup. skipped`)
          if (result.skipped) parts.push(`${result.skipped} invalid`)
          toast.success(parts.length ? `Import complete — ${parts.join(', ')}` : 'Import complete')
        }}
      />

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
                <label htmlFor={`${fieldId}-syncGstin`} className="block text-sm font-medium text-[var(--foreground)] mb-1">GSTIN *</label>
                <input id={`${fieldId}-syncGstin`}
                  type="text"
                  value={syncGstin}
                  onChange={e => setSyncGstin(e.target.value)}
                  placeholder="e.g. 12GSPTN0792G1Z2"
                  maxLength={15}
                  required
                  className="form-input w-full font-mono uppercase"
                />
              </div>
              <div>
                <label htmlFor={`${fieldId}-syncFy`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Financial Year *</label>
                <select id={`${fieldId}-syncFy`} value={syncFy} onChange={e => setSyncFy(e.target.value)} required className="form-input w-full">
                  {buildFyOptions().map(fy => <option key={fy} value={fy}>{fy}</option>)}
                </select>
              </div>
              <p className="text-xs text-[var(--gray-500)]">
                Filer type (Regular vs QRMP) is auto-detected from the GSTR3B filing
                frequency in the portal response. For a freshly-registered GSTIN with
                no filings yet, sync defaults to Regular.
              </p>

              <div className="flex items-center gap-2 rounded-lg border border-dashed border-[var(--card-border)] bg-[var(--background)] p-3 text-xs">
                <span className="flex-1 text-[var(--gray-500)]">
                  Or sync every accounting client with a GSTIN for FY {syncFy}.
                </span>
                <button
                  type="button"
                  onClick={handleSyncAll}
                  disabled={syncingAll}
                  className="btn btn-secondary btn-sm flex items-center gap-2"
                  title="Run sync for every AccountingClient with a GSTIN"
                >
                  <RefreshCw size={13} className={syncingAll ? 'animate-spin' : ''} />
                  {syncingAll ? 'Syncing all…' : 'Sync All Clients'}
                </button>
              </div>

              {syncAllResult && (
                <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-3 text-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--foreground)]">Bulk Sync Result</span>
                    <span className="text-xs text-[var(--gray-500)]">FY {syncAllResult.fy}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    <div className="rounded bg-blue-50 dark:bg-blue-950/40 p-2">
                      <div className="font-semibold text-blue-700 dark:text-blue-300">{syncAllResult.synced}</div>
                      <div className="text-[var(--gray-500)]">Clients synced</div>
                    </div>
                    <div className="rounded bg-green-50 dark:bg-green-950/40 p-2">
                      <div className="font-semibold text-green-700 dark:text-green-300">{syncAllResult.totalUpdated}</div>
                      <div className="text-[var(--gray-500)]">Rows updated</div>
                    </div>
                    <div className="rounded bg-amber-50 dark:bg-amber-950/40 p-2">
                      <div className="font-semibold text-amber-700 dark:text-amber-300">{syncAllResult.totalUnmatched}</div>
                      <div className="text-[var(--gray-500)]">Unmatched</div>
                    </div>
                    <div className="rounded bg-red-50 dark:bg-red-950/40 p-2">
                      <div className="font-semibold text-red-700 dark:text-red-300">{syncAllResult.failed}</div>
                      <div className="text-[var(--gray-500)]">Failed</div>
                    </div>
                  </div>
                  {syncAllResult.failed > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-[var(--gray-500)] hover:text-[var(--foreground)]">
                        Failed clients ({syncAllResult.failed})
                      </summary>
                      <ul className="mt-2 space-y-1 pl-3">
                        {syncAllResult.perClient.filter(c => !c.ok).map((c, i) => (
                          <li key={i} className="text-[var(--gray-500)]">
                            <span className="font-medium text-[var(--foreground)]">{c.clientName}</span>{' '}
                            <span className="font-mono text-[10px]">{c.gstin}</span> — {c.error}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}

              {syncResult && (
                <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-3 text-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--foreground)]">Result</span>
                    <span className="text-xs text-[var(--gray-500)]">
                      GSTIN {syncResult.gstin} · FY {syncResult.fy}
                      {syncResult.usedVariant && (
                        <> · <span className="font-medium">{syncResult.usedVariant}</span>
                          {syncResult.detectedVariant && syncResult.detectedVariant !== 'unknown' && ' (auto-detected)'}
                        </>
                      )}
                    </span>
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
                    <div className="space-y-2">
                      <details className="text-xs">
                        <summary className="cursor-pointer text-[var(--gray-500)] hover:text-[var(--foreground)]">
                          Filed on portal but not tracked here ({syncResult.unmatched.length})
                        </summary>
                        <ul className="mt-2 space-y-1 pl-3">
                          {syncResult.unmatched.map((u, i) => (
                            <li key={i} className="text-[var(--gray-500)]">
                              <span className="font-mono">{u.filingType}</span> · {u.ret_prd} · filed {u.dof} · ARN {u.arn}
                            </li>
                          ))}
                        </ul>
                      </details>
                      <button
                        type="button"
                        onClick={handleImportUnmatched}
                        disabled={importingUnmatched}
                        className="btn btn-secondary btn-sm flex items-center gap-2 text-xs"
                        title="Create tracked filing rows for these portal-filed returns"
                      >
                        <Download size={13} className={importingUnmatched ? 'animate-pulse' : ''} />
                        {importingUnmatched ? 'Importing...' : `Import ${syncResult.unmatched.length} unmatched as FILED`}
                      </button>
                    </div>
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

      <ConfirmDialog
        open={!!confirmDeleteId}
        title="Delete filing entry"
        message="Delete this GST filing entry? This cannot be undone."
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDeleteFiling}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  )
}
