'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search, Calendar, CalendarDays, Flag, Star } from 'lucide-react'
import Pagination from '@/components/Pagination'

const TYPE_LABEL = { GAZETTED: 'Gazetted', RESTRICTED: 'Restricted', COMPANY: 'Company', OPTIONAL: 'Optional' }
const TYPE_BADGE = {
  GAZETTED: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300',
  RESTRICTED: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  COMPANY: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  OPTIONAL: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}
const TYPES = ['', 'GAZETTED', 'RESTRICTED', 'COMPANY', 'OPTIONAL']

function formatDate(d) { return d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—' }
function formatDay(d) { return d ? new Date(d).toLocaleDateString('en-GB', { weekday: 'long' }) : '—' }

export default function EmployeeHolidaysPage() {
  const [holidays, setHolidays] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const yearOptions = useMemo(() => {
    const y = new Date().getFullYear()
    const out = []
    for (let i = y + 2; i >= 2017; i--) out.push(i)
    return out
  }, [])

  const fetchHolidays = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50', status: 'active' })
      if (search) params.set('search', search)
      if (typeFilter) params.set('type', typeFilter)
      if (yearFilter) params.set('year', yearFilter)
      const res = await fetch(`/api/holidays?${params}`)
      const data = await res.json()
      setHolidays(data.holidays || [])
      setTotalPages(data.totalPages || 1)
    } finally { setLoading(false) }
  }, [page, search, typeFilter, yearFilter])

  useEffect(() => { fetchHolidays() }, [fetchHolidays])
  useEffect(() => {
    fetch('/api/holidays/summary').then(r => r.ok ? r.json() : null).then(d => { if (d) setSummary(d) }).catch(() => {})
  }, [])
  useEffect(() => { setPage(1) }, [search, typeFilter, yearFilter])

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-[var(--foreground)]">Holidays</h1>

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="card p-4">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-1"><Calendar size={16} /><span className="text-xs font-medium uppercase tracking-wide">Active {summary.currentYear}</span></div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.activeThisYear}</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 mb-1"><Flag size={16} /><span className="text-xs font-medium uppercase tracking-wide">Gazetted</span></div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.byType.gazetted}</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-[var(--primary)] mb-1"><CalendarDays size={16} /><span className="text-xs font-medium uppercase tracking-wide">Total</span></div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.total}</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-amber-500 dark:text-amber-400 mb-1"><Star size={16} /><span className="text-xs font-medium uppercase tracking-wide">Optional</span></div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{summary.byType.optional}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input placeholder="Search holiday..." value={search} onChange={e => setSearch(e.target.value)} className="form-input w-full pl-9" />
        </div>
        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="form-input w-32! flex-none">
          <option value="">All Years</option>
          {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="form-input w-40! flex-none">
          {TYPES.map(t => <option key={t} value={t}>{t ? TYPE_LABEL[t] : 'All Types'}</option>)}
        </select>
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
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 4 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5"><div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} /></td>
                    ))}
                  </tr>
                ))
              ) : holidays.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">No holidays found.</td></tr>
              ) : holidays.map(h => (
                <tr key={h.id} className="table-row">
                  <td className="px-4 py-3 font-medium text-[var(--foreground)]">{h.name}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(h.date)}{h.endDate && <span> → {formatDate(h.endDate)}</span>}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{formatDay(h.date)}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_BADGE[h.type] || ''}`}>{TYPE_LABEL[h.type] || h.type}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
