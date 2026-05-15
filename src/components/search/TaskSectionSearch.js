'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Search, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Pagination from '@/components/Pagination'
import ResponsiveTable from '@/components/mobile/ResponsiveTable'
import Select from '@/components/Select'

// Generic search page for an accounting section that's a bundle of task
// categories (Income Tax, Balance Sheet, CA Certificate, MCA). Searches the
// section's own Task records — by client name / short code / category — and
// shows them in a filterable, paginated table.
//
// Props:
//   title       — page title (e.g. "Search Income Tax")
//   breadcrumb  — array passed to PageHeader
//   categories  — array of { key, label }; `key` MUST match Task.category in DB
//
// Data comes from /api/tasks?categories=<keys joined>&search=&status=&page=

const STATUS_BADGE = {
  ASSIGNED: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  PROCESSING: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  COMPLETED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  ON_HOLD: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  REVISION: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
}
const STATUSES = ['ASSIGNED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'REVISION']

function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '—'
}

export default function TaskSectionSearch({ title, breadcrumb, categories }) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('') // sub-category filter ('' = whole section)
  const [status, setStatus] = useState('')
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Memoised so the effect doesn't refire on every parent re-render.
  const allKeys = useMemo(() => categories.map(c => c.key).join(','), [categories])
  const labelByKey = useMemo(
    () => Object.fromEntries(categories.map(c => [c.key, c.label])),
    [categories],
  )

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' })
      // A sub-category filter narrows to one key; otherwise the whole section.
      params.set('categories', category || allKeys)
      if (search) params.set('search', search)
      if (status) params.set('status', status)
      const res = await fetch(`/api/tasks?${params}`)
      const data = await res.json()
      setTasks(data.tasks || [])
      setTotal(data.total || 0)
      setTotalPages(data.totalPages || 1)
    } catch {
      setTasks([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, category, status, allKeys])

  useEffect(() => { fetchTasks() }, [fetchTasks])
  useEffect(() => { setPage(1) }, [search, category, status])

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={breadcrumb} title={title}>
        <button
          onClick={fetchTasks}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </PageHeader>

      {/* Search + filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            type="text"
            placeholder="Search by client name or code…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9!"
          />
        </div>
        <Select value={category} onChange={e => setCategory(e.target.value)} className="form-input sm:w-56">
          <option value="">All sub-categories</option>
          {categories.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
        </Select>
        <Select value={status} onChange={e => setStatus(e.target.value)} className="form-input sm:w-44">
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </Select>
      </div>

      <p className="text-sm text-[var(--gray-500)]">{total} task{total === 1 ? '' : 's'}</p>

      <ResponsiveTable
        rows={tasks}
        rowKey={t => t.id}
        loading={loading}
        onRowClick={t => router.push(`/admin/tasks?category=${encodeURIComponent(t.category)}`)}
        columns={[
          {
            key: 'client', primary: true, label: 'Client',
            cell: t => (
              <div>
                <div className="font-medium text-[var(--foreground)]">{t.client?.clientName || '—'}</div>
                {t.client?.clientShortCode && (
                  <div className="text-xs text-[var(--gray-500)]">{t.client.clientShortCode}</div>
                )}
              </div>
            ),
          },
          {
            key: 'category', subtitle: true, label: 'Sub-category',
            cell: t => labelByKey[t.category] || t.category,
            className: 'text-[var(--gray-500)]',
          },
          {
            key: 'description', label: 'Description',
            cell: t => (
              <span title={t.description || ''} className="block max-w-[280px] truncate">
                {t.description || '—'}
              </span>
            ),
            className: 'text-[var(--gray-500)]',
          },
          {
            key: 'status', label: 'Status',
            cell: t => (
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[t.status] || 'bg-[var(--background)] text-[var(--gray-500)]'}`}>
                {(t.status || '—').replace('_', ' ')}
              </span>
            ),
          },
          { key: 'deadline', label: 'Deadline', cell: t => fmtDate(t.deadline), className: 'text-[var(--gray-500)] whitespace-nowrap' },
          { key: 'teamLeader', label: 'Assigned To', cell: t => t.teamLeader?.name || '—', className: 'text-[var(--gray-500)]' },
        ]}
        emptyState={(
          <div className="card px-4 py-12 text-center text-sm text-[var(--gray-500)]">
            {search || category || status
              ? 'No tasks match your search.'
              : `No ${title.replace('Search ', '')} tasks yet.`}
          </div>
        )}
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
