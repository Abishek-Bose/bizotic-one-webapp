'use client'

import { useState, useEffect, useCallback, useId } from 'react'
import { Search, Filter, RefreshCw, X, LifeBuoy } from 'lucide-react'
import Pagination from '@/components/Pagination'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'
import ResponsiveTable from '@/components/mobile/ResponsiveTable'
import RowActions from '@/components/RowActions'
import InlineStatusSelect from '@/components/InlineStatusSelect'
import Select from '@/components/Select'
import { useToast } from '@/components/Toast'

const STATUS_BADGE = {
  OPEN: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  RESOLVED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  CLOSED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}
const PRIORITY_BADGE = {
  LOW: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  MEDIUM: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300',
  HIGH: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
}
const STATUSES = ['OPEN', 'PENDING', 'RESOLVED', 'CLOSED']
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH']

const STATUS_OPTIONS = STATUSES.map(s => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase(), className: STATUS_BADGE[s] }))
const PRIORITY_OPTIONS = PRIORITIES.map(p => ({ value: p, label: p.charAt(0) + p.slice(1).toLowerCase(), className: PRIORITY_BADGE[p] }))

function fmtDateTime(d) {
  if (!d) return '—'
  const dt = new Date(d)
  return `${dt.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })} ${dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}`
}
function formatRole(role) {
  return role?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) || '—'
}

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState([])
  const fieldId = useId()
  const [stats, setStats] = useState({ total: 0, OPEN: 0, PENDING: 0, RESOLVED: 0, CLOSED: 0 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [viewing, setViewing] = useState(null)

  const toast = useToast()

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (search) params.set('search', search)
      if (status) params.set('status', status)
      if (priority) params.set('priority', priority)
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      const res = await fetch(`/api/support-tickets?${params}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load')
      setTickets(data.tickets || [])
      setStats(data.stats || { total: 0, OPEN: 0, PENDING: 0, RESOLVED: 0, CLOSED: 0 })
      setTotal(data.total || 0)
      setTotalPages(data.totalPages || 1)
    } catch {
      setTickets([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, status, priority, from, to])

  useEffect(() => { fetchTickets() }, [fetchTickets])
  useEffect(() => { setPage(1) }, [search, status, priority, from, to])

  async function patchTicket(id, patch) {
    const res = await fetch(`/api/support-tickets/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    if (res.ok) { toast.success('Ticket updated'); fetchTickets() }
    else toast.error('Failed to update')
  }

  async function deleteTicket(id) {
    if (!confirm('Delete this support ticket?')) return
    const res = await fetch(`/api/support-tickets/${id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Ticket deleted'); fetchTickets() }
    else toast.error('Failed to delete')
  }

  function clearFilters() {
    setSearch(''); setStatus(''); setPriority(''); setFrom(''); setTo('')
  }
  const hasActiveFilters = search || status || priority || from || to

  const STAT_CARDS = [
    { label: 'Total Tickets', value: stats.total, className: 'border-[var(--card-border)]' },
    { label: 'Open', value: stats.OPEN, className: 'border-blue-200 dark:border-blue-900' },
    { label: 'Pending', value: stats.PENDING, className: 'border-amber-200 dark:border-amber-900' },
    { label: 'Resolved', value: stats.RESOLVED, className: 'border-green-200 dark:border-green-900' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'System', 'Support Tickets']} title="Support Tickets">
        <button
          onClick={fetchTickets}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </PageHeader>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STAT_CARDS.map(c => (
          <div key={c.label} className={`rounded-lg border bg-[var(--card-bg)] p-4 ${c.className}`}>
            <div className="text-xs font-medium text-[var(--gray-500)]">{c.label}</div>
            <div className="mt-1 text-2xl font-bold text-[var(--foreground)] tabular-nums">{c.value}</div>
          </div>
        ))}
      </div>

      {/* Search + filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
            <input
              type="text"
              placeholder="Search by subject, message, or requester..."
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
            <div className="min-w-[150px]">
              <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Status</label>
              <Select value={status} onChange={e => setStatus(e.target.value)} className="form-input">
                <option value="">All Statuses</option>
                {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
              </Select>
            </div>
            <div className="min-w-[150px]">
              <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Priority</label>
              <Select value={priority} onChange={e => setPriority(e.target.value)} className="form-input">
                <option value="">All Priorities</option>
                {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>)}
              </Select>
            </div>
            <div>
              <label htmlFor={`${fieldId}-from`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">From Date</label>
              <DateInput id={`${fieldId}-from`} value={from} onChange={e => setFrom(e.target.value)} className="form-input" />
            </div>
            <div>
              <label htmlFor={`${fieldId}-to`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">To Date</label>
              <DateInput id={`${fieldId}-to`} value={to} onChange={e => setTo(e.target.value)} className="form-input" />
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="rounded-lg px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </div>

      <p className="text-sm text-[var(--gray-500)]">{total} ticket{total === 1 ? '' : 's'}</p>

      <ResponsiveTable
        rows={tickets}
        rowKey={t => t.id}
        loading={loading}
        columns={[
          {
            key: 'subject', primary: true, label: 'Subject',
            cell: t => (
              <div>
                <div className="font-medium text-[var(--foreground)]">{t.subject || '(no subject)'}</div>
                <div className="truncate max-w-[280px] text-xs text-[var(--gray-500)]">{t.message}</div>
              </div>
            ),
          },
          {
            key: 'requester', subtitle: true, label: 'Requester',
            cell: t => (
              <div>
                <div className="text-[var(--foreground)]">{t.requesterName}</div>
                <div className="text-xs text-[var(--gray-500)]">{t.requesterEmail || '—'} · {formatRole(t.requesterRole)}</div>
              </div>
            ),
          },
          {
            key: 'priority', label: 'Priority',
            cell: t => (
              <InlineStatusSelect
                value={t.priority}
                options={PRIORITY_OPTIONS}
                onChange={newPriority => patchTicket(t.id, { priority: newPriority })}
              />
            ),
          },
          {
            key: 'status', label: 'Status',
            cell: t => (
              <InlineStatusSelect
                value={t.status}
                options={STATUS_OPTIONS}
                onChange={newStatus => patchTicket(t.id, { status: newStatus })}
              />
            ),
          },
          { key: 'createdAt', label: 'Created', cell: t => fmtDateTime(t.createdAt), className: 'text-[var(--gray-500)] whitespace-nowrap' },
          { key: 'updatedAt', label: 'Last Updated', cell: t => fmtDateTime(t.updatedAt), className: 'text-[var(--gray-500)] whitespace-nowrap' },
        ]}
        actions={t => (
          <RowActions
            onView={() => setViewing(t)}
            onDelete={() => deleteTicket(t.id)}
          />
        )}
        emptyState={(
          <div className="card flex flex-col items-center gap-2 px-4 py-12 text-center text-sm text-[var(--gray-500)]">
            <LifeBuoy size={28} className="text-[var(--gray-300)]" />
            No support tickets yet. Requests submitted from the in-app Support button show up here.
          </div>
        )}
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* View ticket modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setViewing(null)}>
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--foreground)]">
                <LifeBuoy size={16} className="text-emerald-600" />
                {viewing.subject || '(no subject)'}
              </h2>
              <button onClick={() => setViewing(null)} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-[var(--gray-500)]">Requester</div>
                  <div className="text-[var(--foreground)]">{viewing.requesterName}</div>
                </div>
                <div>
                  <div className="text-xs text-[var(--gray-500)]">Email</div>
                  <div className="text-[var(--foreground)] break-all">{viewing.requesterEmail || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-[var(--gray-500)]">Role</div>
                  <div className="text-[var(--foreground)]">{formatRole(viewing.requesterRole)}</div>
                </div>
                <div>
                  <div className="text-xs text-[var(--gray-500)]">Submitted</div>
                  <div className="text-[var(--foreground)]">{fmtDateTime(viewing.createdAt)}</div>
                </div>
                <div>
                  <div className="text-xs text-[var(--gray-500)]">Status</div>
                  <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[viewing.status]}`}>
                    {viewing.status.charAt(0) + viewing.status.slice(1).toLowerCase()}
                  </span>
                </div>
                <div>
                  <div className="text-xs text-[var(--gray-500)]">Priority</div>
                  <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_BADGE[viewing.priority]}`}>
                    {viewing.priority.charAt(0) + viewing.priority.slice(1).toLowerCase()}
                  </span>
                </div>
              </div>
              <div>
                <div className="mb-1 text-xs text-[var(--gray-500)]">Message</div>
                <div className="whitespace-pre-wrap rounded-lg bg-[var(--background)] p-3 text-sm text-[var(--foreground)]">
                  {viewing.message}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
