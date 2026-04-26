'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Plus, Search, Pencil, Trash2, Calendar, CalendarDays, Flag, Landmark, Star, DownloadCloud,
} from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import HolidayFormModal from '@/components/holidays/HolidayFormModal'
import PageHeader from '@/components/PageHeader'

const TYPE_LABEL = {
  GAZETTED: 'Gazetted',
  RESTRICTED: 'Restricted',
  COMPANY: 'Company',
  OPTIONAL: 'Optional',
}

const TYPE_BADGE = {
  GAZETTED: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300',
  RESTRICTED: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  COMPANY: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  OPTIONAL: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

const TYPES = ['', 'GAZETTED', 'RESTRICTED', 'COMPANY', 'OPTIONAL']

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDay(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { weekday: 'long' })
}

const EXPORT_COLUMNS = [
  { label: 'Name', accessor: h => h.name },
  { label: 'Date', accessor: h => formatDate(h.date) },
  { label: 'End Date', accessor: h => formatDate(h.endDate) },
  { label: 'Day', accessor: h => formatDay(h.date) },
  { label: 'Type', accessor: h => TYPE_LABEL[h.type] || h.type },
  { label: 'Locations', accessor: h => (h.locations || []).join(', ') },
  { label: 'Status', accessor: h => h.isActive ? 'Active' : 'Inactive' },
  { label: 'Notes', accessor: h => h.notes || '' },
]

export default function HolidaysPage() {
  const [holidays, setHolidays] = useState([])
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [seeding, setSeeding] = useState(false)
  const toast = useToast()

  const yearOptions = useMemo(() => {
    const y = new Date().getFullYear()
    const out = []
    for (let i = y + 2; i >= 2017; i--) out.push(i)
    return out
  }, [])

  const fetchHolidays = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (search) params.set('search', search)
      if (typeFilter) params.set('type', typeFilter)
      if (statusFilter) params.set('status', statusFilter)
      if (yearFilter) params.set('year', yearFilter)
      const res = await fetch(`/api/holidays?${params}`)
      const data = await res.json()
      setHolidays(data.holidays || [])
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }, [page, search, typeFilter, statusFilter, yearFilter])

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/holidays/summary')
      if (!res.ok) return
      setSummary(await res.json())
    } catch { /* silent */ }
  }, [])

  useEffect(() => { fetchHolidays() }, [fetchHolidays])
  useEffect(() => { fetchSummary() }, [fetchSummary])
  useEffect(() => { setPage(1) }, [search, typeFilter, statusFilter, yearFilter])

  function handleAdd() { setEditing(null); setShowForm(true) }
  function handleEdit(h) { setEditing(h); setShowForm(true) }

  async function handleDelete(h) {
    if (!confirm(`Delete holiday "${h.name}"?`)) return
    const res = await fetch(`/api/holidays/${h.id}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Failed to delete'); return }
    toast.success('Holiday deleted')
    fetchHolidays()
    fetchSummary()
  }

  async function handleSeed() {
    if (!confirm('Import the built-in Indian holiday calendar (2025–2027)? Existing entries are kept.')) return
    setSeeding(true)
    try {
      const res = await fetch('/api/holidays/seed', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed to seed'); return }
      toast.success(`Imported ${data.inserted} new holidays`)
      fetchHolidays()
      fetchSummary()
    } finally {
      setSeeding(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'HR', 'Holidays']} title="Holidays" count={summary?.total} />

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
          <div className="card p-4">
            <div className="flex items-center gap-2 text-[var(--primary)] mb-1">
              <CalendarDays size={16} />
              <span className="text-xs font-medium uppercase tracking-wide">Total Holidays</span>
            </div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.total}</p>
            <p className="text-xs text-[var(--gray-500)] mt-0.5">All time</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-1">
              <Calendar size={16} />
              <span className="text-xs font-medium uppercase tracking-wide">Active in {summary.currentYear}</span>
            </div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.activeThisYear}</p>
            <p className="text-xs text-[var(--gray-500)] mt-0.5">Observed this year</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 mb-1">
              <Flag size={16} />
              <span className="text-xs font-medium uppercase tracking-wide">Gazetted</span>
            </div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.byType.gazetted}</p>
            <p className="text-xs text-[var(--gray-500)] mt-0.5">National</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-1">
              <Landmark size={16} />
              <span className="text-xs font-medium uppercase tracking-wide">Company</span>
            </div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.byType.company}</p>
            <p className="text-xs text-[var(--gray-500)] mt-0.5">Organization-specific</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-amber-500 dark:text-amber-400 mb-1">
              <Star size={16} />
              <span className="text-xs font-medium uppercase tracking-wide">Optional</span>
            </div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.byType.optional}</p>
            <p className="text-xs text-[var(--gray-500)] mt-0.5">Employee choice</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            placeholder="Search holiday name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9"
          />
        </div>
        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="form-input w-32! flex-none">
          <option value="">All Years</option>
          {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="form-input w-40! flex-none">
          {TYPES.map(t => <option key={t} value={t}>{t ? TYPE_LABEL[t] : 'All Types'}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-input w-36! flex-none">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <div className="ml-auto flex items-center gap-2">
          <ExportButton columns={EXPORT_COLUMNS} rows={holidays} filename="holidays" title="Holidays" />
          {summary && summary.total === 0 && (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50"
            >
              <DownloadCloud size={15} /> {seeding ? 'Seeding…' : 'Import Indian Calendar'}
            </button>
          )}
          <button onClick={handleAdd} className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Add Holiday
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left">Holiday</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Day</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Locations</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 7 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : holidays.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No holidays yet. Click <strong>Add Holiday</strong> or <strong>Import Indian Calendar</strong> to get started.
                  </td>
                </tr>
              ) : (
                holidays.map(h => (
                  <tr key={h.id} className="table-row">
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                      {h.name}
                      {h.notes && <div className="text-xs italic text-[var(--gray-500)] truncate max-w-[260px]" title={h.notes}>{h.notes}</div>}
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">
                      {formatDate(h.date)}
                      {h.endDate && <span> → {formatDate(h.endDate)}</span>}
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{formatDay(h.date)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_BADGE[h.type] || ''}`}>
                        {TYPE_LABEL[h.type] || h.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{(h.locations || []).join(', ') || '—'}</td>
                    <td className="px-4 py-3">
                      {h.isActive ? (
                        <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">Active</span>
                      ) : (
                        <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">Inactive</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => handleEdit(h)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => handleDelete(h)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400">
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

      <HolidayFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        editing={editing}
        onSaved={() => { fetchHolidays(); fetchSummary(); toast.success(editing ? 'Holiday updated' : 'Holiday created') }}
      />
    </div>
  )
}
