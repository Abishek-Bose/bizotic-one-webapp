'use client'

import { useState, useEffect, useCallback, useId } from 'react'
import { Search, Filter, RefreshCw } from 'lucide-react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'
import Select from '@/components/Select'

const ACTION_OPTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'CREATE', label: 'Create' },
  { value: 'UPDATE', label: 'Update' },
  { value: 'DELETE', label: 'Delete' },
]

const ENTITY_OPTIONS = [
  { value: '', label: 'All Modules' },
  { value: 'CompanyIncorporation', label: 'Company Incorporation Forms' },
  { value: 'DirectorKyc',          label: 'Director & KYC Forms' },
  { value: 'AnnualFiling',         label: 'Annual Filing Forms' },
  { value: 'ChargeLoan',           label: 'Charge & Loan Related' },
  { value: 'ShareCapital',         label: 'Share & Capital Related' },
  { value: 'LLP',                  label: 'LLP Forms' },
  { value: 'ClosureStrikeOff',     label: 'Closure / Strike Off' },
  { value: 'EventBased',           label: 'Event Based Forms' },
]

const ACTION_BADGE = {
  CREATE: 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300',
  UPDATE: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
  DELETE: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300',
}

const ENTITY_LABELS = ENTITY_OPTIONS.reduce((acc, o) => {
  if (o.value) acc[o.value] = o.label
  return acc
}, {})

const EXPORT_COLUMNS = [
  { label: 'Date', accessor: a => new Date(a.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) },
  { label: 'Time', accessor: a => new Date(a.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) },
  { label: 'Action', accessor: a => a.action },
  { label: 'Module', accessor: a => ENTITY_LABELS[a.entityType] || a.entityType },
  { label: 'User', accessor: a => a.user?.name || '' },
  { label: 'Role', accessor: a => a.user?.role?.replace('_', ' ') || '' },
  { label: 'Client', accessor: a => a.clientName || '' },
  { label: 'Company', accessor: a => a.companyName || '' },
  { label: 'CIN', accessor: a => a.cin || '' },
  { label: 'Form', accessor: a => a.mcaForm || '' },
  { label: 'Details', accessor: a => a.details || '' },
]

function formatRole(role) {
  return role?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) || ''
}

export default function McaLogPage() {
  const [activities, setActivities] = useState([])
  const fieldId = useId()
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const [entityType, setEntityType] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const fetchActivities = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '30' })
      if (search) params.set('search', search)
      if (action) params.set('action', action)
      if (entityType) params.set('entityType', entityType)
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      const res = await fetch(`/api/mca-activity?${params}`)
      const data = await res.json()
      setActivities(data.activities || [])
      setTotal(data.total || 0)
      setTotalPages(data.totalPages || 1)
    } catch {
      setActivities([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, action, entityType, from, to])

  useEffect(() => { fetchActivities() }, [fetchActivities])
  useEffect(() => { setPage(1) }, [search, action, entityType, from, to])

  function clearFilters() {
    setSearch('')
    setAction('')
    setEntityType('')
    setFrom('')
    setTo('')
  }

  const hasActiveFilters = search || action || entityType || from || to

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'MCA', 'Log']} title="MCA Log">
        <ExportButton columns={EXPORT_COLUMNS} rows={activities} filename="mca-log" title="MCA Activity Log" />
        <button
          onClick={fetchActivities}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </PageHeader>

      <p className="text-sm text-[var(--gray-500)]">{total} entr{total === 1 ? 'y' : 'ies'} logged</p>

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
            <input
              type="text"
              placeholder="Search by client, company, CIN, form, or details..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="form-input w-full pl-9!"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
              hasActiveFilters
                ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                : 'border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] hover:bg-[var(--primary-light)]'
            }`}
          >
            <Filter size={14} />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--card-border)] bg-[var(--background)]/50 p-4">
            <div className="min-w-[160px]">
              <label className="block text-xs font-medium text-[var(--gray-500)] mb-1">Action</label>
              <Select
                value={action}
                onChange={e => setAction(e.target.value)}
                className="form-input"
              >
                {ACTION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            </div>
            <div className="min-w-[220px]">
              <label className="block text-xs font-medium text-[var(--gray-500)] mb-1">Module</label>
              <Select
                value={entityType}
                onChange={e => setEntityType(e.target.value)}
                className="form-input"
              >
                {ENTITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            </div>
            <div>
              <label htmlFor={`${fieldId}-from`} className="block text-xs font-medium text-[var(--gray-500)] mb-1">From Date</label>
              <DateInput id={`${fieldId}-from`} value={from} onChange={e => setFrom(e.target.value)} className="form-input" />
            </div>
            <div>
              <label htmlFor={`${fieldId}-to`} className="block text-xs font-medium text-[var(--gray-500)] mb-1">To Date</label>
              <DateInput id={`${fieldId}-to`} value={to} onChange={e => setTo(e.target.value)} className="form-input" />
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="rounded-lg px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left">Date & Time</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">Module</th>
                <th className="px-4 py-3 text-left">User</th>
                <th className="px-4 py-3 text-left">Client / Company / CIN</th>
                <th className="px-4 py-3 text-left">Form / Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 w-24 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : activities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No MCA activity yet. Create, edit, or delete entries in the MCA modules to populate this log.
                  </td>
                </tr>
              ) : (
                activities.map(a => (
                  <tr key={a.id} className="table-row">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-[var(--foreground)]">{new Date(a.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })}</div>
                      <div className="text-xs text-[var(--gray-500)]">{new Date(a.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ACTION_BADGE[a.action] || 'bg-[var(--background)] text-[var(--gray-500)]'}`}>{a.action}</span>
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">
                      <div>{ENTITY_LABELS[a.entityType] || a.entityType}</div>
                      {a.entityLabel && <div className="text-xs text-[var(--gray-500)] truncate max-w-[200px]">{a.entityLabel}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--foreground)]">{a.user?.name || '—'}</div>
                      <div className="text-xs text-[var(--gray-500)]">{formatRole(a.user?.role)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-[var(--foreground)]">{a.clientName || '—'}</div>
                      {a.companyName && <div className="text-xs text-[var(--gray-500)]">{a.companyName}</div>}
                      {a.cin && <div className="text-xs font-mono text-[var(--gray-500)]">{a.cin}</div>}
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)] max-w-[400px]">
                      {a.mcaForm && <div className="text-xs truncate" title={a.mcaForm}>{a.mcaForm}</div>}
                      <div className="truncate text-xs text-[var(--gray-500)]" title={a.details || ''}>{a.details || '—'}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="md:hidden divide-y divide-[var(--table-border)]">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-4 space-y-2">
                <div className="h-4 w-32 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
                <div className="h-3 w-48 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
              </div>
            ))
          ) : activities.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--gray-500)]">No MCA activity yet.</div>
          ) : (
            activities.map(a => (
              <div key={a.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ACTION_BADGE[a.action] || ''}`}>{a.action}</span>
                  <span className="text-xs text-[var(--gray-500)]">
                    {new Date(a.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })} {new Date(a.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="text-sm text-[var(--foreground)]">{ENTITY_LABELS[a.entityType] || a.entityType} · {a.clientName || '—'}</div>
                {a.companyName && <div className="text-xs text-[var(--gray-500)]">{a.companyName}</div>}
                {a.cin && <div className="text-xs font-mono text-[var(--gray-500)]">{a.cin}</div>}
                {a.mcaForm && <div className="text-xs text-[var(--gray-500)]">{a.mcaForm}</div>}
                {a.details && <div className="text-xs text-[var(--gray-500)]">{a.details}</div>}
                <div className="text-xs text-[var(--gray-500)]">By <span className="font-medium text-[var(--foreground)]">{a.user?.name || '—'}</span> ({formatRole(a.user?.role)})</div>
              </div>
            ))
          )}
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
