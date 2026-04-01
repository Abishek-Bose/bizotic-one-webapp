'use client'

import { useState, useEffect, useCallback } from 'react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import { Search, Filter, RefreshCw } from 'lucide-react'

const ACTION_COLORS = {
  TASK_CREATED: 'bg-blue-50 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
  STATUS_CHANGED: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300',
  FILE_UPLOADED: 'bg-purple-50 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300',
  INVOICE_CREATED: 'bg-green-50 text-green-700 dark:bg-green-900/50 dark:text-green-300',
  PAYMENT_UPDATED: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
}

const ACTION_LABELS = {
  TASK_CREATED: 'Task Created',
  STATUS_CHANGED: 'Status Changed',
  FILE_UPLOADED: 'File Uploaded',
  INVOICE_CREATED: 'Invoice Created',
  PAYMENT_UPDATED: 'Payment Updated',
}

const ACTION_OPTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'TASK_CREATED', label: 'Task Created' },
  { value: 'STATUS_CHANGED', label: 'Status Changed' },
  { value: 'FILE_UPLOADED', label: 'File Uploaded' },
  { value: 'INVOICE_CREATED', label: 'Invoice Created' },
  { value: 'PAYMENT_UPDATED', label: 'Payment Updated' },
]

const EXPORT_COLUMNS = [
  { label: 'Date', accessor: a => new Date(a.createdAt).toLocaleDateString('en-IN') },
  { label: 'Time', accessor: a => new Date(a.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) },
  { label: 'Action', accessor: a => ACTION_LABELS[a.action] || a.action },
  { label: 'User', accessor: a => a.user?.name || '' },
  { label: 'Role', accessor: a => a.user?.role?.replace('_', ' ') || '' },
  { label: 'Client', accessor: a => a.task?.client?.clientName || '' },
  { label: 'Task', accessor: a => a.task?.category || '' },
  { label: 'Details', accessor: a => a.details },
]

export default function AuditLogPage() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Filters
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const fetchActivities = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 30 })
      if (search) params.set('search', search)
      if (action) params.set('action', action)
      if (from) params.set('from', from)
      if (to) params.set('to', to)

      const res = await fetch(`/api/activity?${params}`)
      const data = await res.json()

      setActivities(data.activities || [])
      setTotalPages(data.totalPages || 1)
      setTotal(data.total || 0)
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [page, search, action, from, to])

  useEffect(() => {
    fetchActivities()
  }, [fetchActivities])

  function handleSearch(e) {
    e.preventDefault()
    setPage(1)
    fetchActivities()
  }

  function clearFilters() {
    setSearch('')
    setAction('')
    setFrom('')
    setTo('')
    setPage(1)
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  function formatTime(dateStr) {
    const d = new Date(dateStr)
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  function formatRole(role) {
    return role?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) || ''
  }

  const hasActiveFilters = search || action || from || to

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Audit Log</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {total} total activities
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ExportButton columns={EXPORT_COLUMNS} rows={activities} filename="audit-log" title="Audit Log Report" />
          <button
            onClick={fetchActivities}
            className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <form onSubmit={handleSearch} className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by user, client, task, or details..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-2 pl-9 pr-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            />
          </form>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
              hasActiveFilters
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
            }`}
          >
            <Filter size={14} />
            Filters
          </button>
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div className="flex flex-wrap items-end gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-4">
            <div className="w-full sm:w-auto sm:min-w-[160px]">
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Action Type</label>
              <select
                value={action}
                onChange={(e) => { setAction(e.target.value); setPage(1) }}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-1.5 px-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
              >
                {ACTION_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">From Date</label>
              <input
                type="date"
                value={from}
                onChange={(e) => { setFrom(e.target.value); setPage(1) }}
                className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-1.5 px-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">To Date</label>
              <input
                type="date"
                value={to}
                onChange={(e) => { setTo(e.target.value); setPage(1) }}
                className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-1.5 px-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
              />
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="rounded-lg px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </div>

      {/* Activity Table */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
                <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Date & Time</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Action</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">User</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Client / Task</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 w-24 rounded bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : activities.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-zinc-400 dark:text-zinc-500">
                    No activities found
                  </td>
                </tr>
              ) : (
                activities.map(a => (
                  <tr key={a.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-sm text-zinc-900 dark:text-zinc-100">{formatDate(a.createdAt)}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{formatTime(a.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${ACTION_COLORS[a.action] || 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                        {ACTION_LABELS[a.action] || a.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{a.user?.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{formatRole(a.user?.role)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-zinc-900 dark:text-zinc-100">
                        {a.task?.client?.clientName || '—'}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {a.task?.category || ''}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-zinc-700 dark:text-zinc-300 max-w-xs truncate">{a.details}</p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden divide-y divide-zinc-100 dark:divide-zinc-800">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-4 space-y-2">
                <div className="h-4 w-32 rounded bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                <div className="h-3 w-48 rounded bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                <div className="h-3 w-40 rounded bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
              </div>
            ))
          ) : activities.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-400 dark:text-zinc-500">
              No activities found
            </div>
          ) : (
            activities.map(a => (
              <div key={a.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ACTION_COLORS[a.action] || 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                    {ACTION_LABELS[a.action] || a.action}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {formatDate(a.createdAt)} {formatTime(a.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">{a.details}</p>
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{a.user?.name}</span>
                  <span>·</span>
                  <span>{a.task?.client?.clientName}</span>
                  {a.task?.category && (
                    <>
                      <span>·</span>
                      <span>{a.task.category}</span>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Pagination */}
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
