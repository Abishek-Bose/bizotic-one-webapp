'use client'

import { useEffect, useRef, useState, useId } from 'react'
import {
  Plus, Search, X, Loader2, Pencil, Trash2, FileSignature,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import BottomSheet from '@/components/mobile/BottomSheet'
import DateInput from '@/components/DateInput'
import Select from '@/components/Select'
import { useToast } from '@/components/Toast'
import { useHasPermission } from '@/components/UserContext'

const STATUS_OPTIONS = [
  { value: 'RENEWAL', label: 'Renewal' },
  { value: 'NOT_RENEWAL', label: 'Not Renewal' },
]

function statusLabel(s) {
  return STATUS_OPTIONS.find(o => o.value === s)?.label || s
}

function statusPillClass(s) {
  if (s === 'NOT_RENEWAL') {
    return 'bg-[var(--gray-100)] text-[var(--gray-500)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)]'
  }
  return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
}

// Days from "today, midnight IST" until the validity date. Negative = expired.
// null when validity isn't set.
function daysUntil(validity) {
  if (!validity) return null
  const now = new Date()
  const todayIST = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  todayIST.setHours(0, 0, 0, 0)
  const target = new Date(validity)
  target.setHours(0, 0, 0, 0)
  return Math.round((target - todayIST) / 86400000)
}

// Returns null (no badge) for entries that are more than 90 days from expiry,
// or { label, className } describing the urgency. Used in the table cell.
function expiryBadge(days) {
  if (days === null) return null
  if (days < 0) {
    return {
      label: `Expired ${-days}d ago`,
      className: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300',
    }
  }
  if (days === 0) {
    return { label: 'Expires today', className: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' }
  }
  if (days <= 7) {
    return { label: `${days}d left`, className: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' }
  }
  if (days <= 30) {
    return { label: `${days}d left`, className: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' }
  }
  if (days <= 90) {
    return {
      label: `${days}d left`,
      className: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
    }
  }
  return null
}

const EXPIRY_FILTERS = [
  { value: 'all', label: 'All DSCs' },
  { value: 'expired', label: 'Expired' },
  { value: '30', label: 'Expiring in 30 days' },
  { value: '60', label: 'Expiring in 60 days' },
  { value: '90', label: 'Expiring in 90 days' },
]

function matchesExpiryFilter(entry, filter) {
  if (filter === 'all') return true
  const d = daysUntil(entry.validity)
  if (d === null) return filter === 'all'
  if (filter === 'expired') return d < 0
  const limit = parseInt(filter, 10)
  return d >= 0 && d <= limit
}

// Convert ISO datetime to YYYY-MM-DD for <input type="date"> default value.
function toDateInputValue(d) {
  if (!d) return ''
  const dt = new Date(d)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toISOString().split('T')[0]
}

export default function DscManagementClient() {
  const toast = useToast()
  const hasPerm = useHasPermission()
  const [mounted, setMounted] = useState(false)
  const fieldId = useId()
  useEffect(() => { setMounted(true) }, [])

  const canCreate = mounted && hasPerm('dsc.create')
  const canEdit = mounted && hasPerm('dsc.edit')
  const canDelete = mounted && hasPerm('dsc.delete')

  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  // Sprint 4 DSC PR: client-side expiry filter. The /api/dsc endpoint
  // doesn't (yet) support a validity range query, so we filter the loaded
  // page in JS. Fine for the typical few-dozen entries per org.
  const [expiryFilter, setExpiryFilter] = useState('all')

  const fetchEntries = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/dsc?limit=100')
      const data = await res.json()
      if (res.ok) setEntries(data.entries || [])
    } catch {
      // empty state covers the failure case
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchEntries() }, [])

  const handleEdit = (entry) => {
    if (!canEdit) return
    setEditing(entry)
    setShowForm(true)
  }

  const handleDelete = async (entry) => {
    if (!canDelete) return
    if (!confirm(`Delete DSC entry for ${entry.client?.clientName}?`)) return
    setDeletingId(entry.id)
    try {
      const res = await fetch(`/api/dsc/${entry.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Failed to delete')
        return
      }
      setEntries(prev => prev.filter(e => e.id !== entry.id))
      toast.success('DSC entry deleted')
    } catch {
      toast.error('Network error')
    } finally {
      setDeletingId(null)
    }
  }

  const visibleEntries = entries.filter((e) => matchesExpiryFilter(e, expiryFilter))

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'CRM', 'Tasks']} title="DSC Management" count={visibleEntries.length}>
        <Select
          aria-label="Filter by expiry"
          value={expiryFilter}
          onChange={(e) => setExpiryFilter(e.target.value)}
          className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
        >
          {EXPIRY_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </Select>
        {canCreate && (
          <button
            type="button"
            onClick={() => { setEditing(null); setShowForm(true) }}
            className="btn btn-primary flex items-center gap-2"
          >
            <Plus size={16} /> DSC
          </button>
        )}
      </PageHeader>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-[var(--gray-500)]">
            <Loader2 className="animate-spin" size={20} />
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div
              className="flex size-12 items-center justify-center rounded-full"
              style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}
            >
              <FileSignature size={20} />
            </div>
            <h2 className="text-base font-semibold text-[var(--foreground)]">
              {entries.length === 0 ? 'No DSC records yet' : 'No DSCs match this filter'}
            </h2>
            <p className="max-w-md text-sm text-[var(--gray-500)]">
              {entries.length === 0
                ? <>Click <span className="font-medium">DSC</span> to add a digital signature certificate for a client.</>
                : 'Try a different expiry filter or clear it to see all DSC records.'}
            </p>
          </div>
        ) : (
          <DscTable
            entries={visibleEntries}
            onEdit={canEdit ? handleEdit : null}
            onDelete={canDelete ? handleDelete : null}
            deletingId={deletingId}
          />
        )}
      </div>

      <DscFormSheet
        open={showForm}
        editing={editing}
        onClose={() => { setShowForm(false); setEditing(null) }}
        onSaved={(entry) => {
          setEntries(prev => {
            const idx = prev.findIndex(e => e.id === entry.id)
            return idx >= 0
              ? prev.map((e, i) => (i === idx ? entry : e))
              : [entry, ...prev]
          })
          setShowForm(false)
          setEditing(null)
        }}
      />
    </div>
  )
}

// ── Table ──────────────────────────────────────────────────────────────

function DscTable({ entries, onEdit, onDelete, deletingId }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-[var(--background)]/40 text-xs uppercase tracking-wider text-[var(--gray-500)]">
          <tr>
            <th className="px-4 py-3 text-left">Client</th>
            <th className="px-4 py-3 text-left">Type</th>
            <th className="px-4 py-3 text-left">Class</th>
            <th className="px-4 py-3 text-left">Starting Date</th>
            <th className="px-4 py-3 text-left">Validity</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="w-24 px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--card-border)]">
          {entries.map(e => (
            <tr key={e.id} className="hover:bg-[var(--background)]/40">
              <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                {e.client?.clientName || '—'}
                {e.client?.clientShortCode && (
                  <span className="ml-2 text-xs text-[var(--gray-500)]">
                    ({e.client.clientShortCode})
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-[var(--gray-500)]">{e.type || '—'}</td>
              <td className="px-4 py-3 text-[var(--gray-500)]">{e.dscClass || '—'}</td>
              <td className="px-4 py-3 text-[var(--gray-500)]">{formatDate(e.startingDate)}</td>
              <td className="px-4 py-3">
                {(() => {
                  const days = daysUntil(e.validity)
                  const badge = expiryBadge(days)
                  return (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[var(--gray-500)]">{formatDate(e.validity)}</span>
                      {badge && (
                        <span className={`inline-block self-start rounded-full px-2 py-0.5 text-[11px] font-medium ${badge.className}`}>
                          {badge.label}
                        </span>
                      )}
                    </div>
                  )
                })()}
              </td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusPillClass(e.status)}`}>
                  {statusLabel(e.status)}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(e)}
                      className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--background)] hover:text-[var(--primary)]"
                      title="Edit DSC entry"
                    >
                      <Pencil size={15} />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(e)}
                      disabled={deletingId === e.id}
                      className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-500 disabled:opacity-30 dark:hover:bg-red-950/40"
                      title="Delete DSC entry"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Form sheet ─────────────────────────────────────────────────────────

function DscFormSheet({ open, onClose, onSaved, editing }) {
  const toast = useToast()
  const editingId = editing?.id || null
  // Sprint 4 DSC PR: local useId so the labels inside the sheet have unique
  // ids without leaking the parent's id. Pre-Sprint-4 this referenced an
  // undefined `fieldId` and threw at SSR.
  const fieldId = useId()

  const [client, setClient] = useState(null)
  const [clientSearch, setClientSearch] = useState('')
  const [clientResults, setClientResults] = useState([])
  const [showClients, setShowClients] = useState(false)
  const [recentClients, setRecentClients] = useState([])
  const [type, setType] = useState('')
  const [dscClass, setDscClass] = useState('')
  const [startingDate, setStartingDate] = useState('')
  const [validity, setValidity] = useState('')
  const [status, setStatus] = useState('RENEWAL')
  const [saving, setSaving] = useState(false)
  const clientBoxRef = useRef(null)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setClient(editing.client || null)
      setClientSearch(editing.client?.clientName || '')
      setType(editing.type || '')
      setDscClass(editing.dscClass || '')
      setStartingDate(toDateInputValue(editing.startingDate))
      setValidity(toDateInputValue(editing.validity))
      setStatus(editing.status || 'RENEWAL')
    } else {
      setClient(null)
      setClientSearch('')
      setType('')
      setDscClass('')
      setStartingDate('')
      setValidity('')
      setStatus('RENEWAL')
    }
    setClientResults([])

    fetch('/api/clients?limit=6&picker=true')
      .then(r => r.json())
      .then(d => setRecentClients(d.clients || []))
      .catch(() => {})
  }, [open, editing])

  // Close client dropdown on outside click.
  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (clientBoxRef.current && !clientBoxRef.current.contains(e.target)) {
        setShowClients(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const searchClients = async (term) => {
    setClientSearch(term)
    setClient(null)
    if (term.length < 2) {
      setClientResults([])
      setShowClients(term.length === 0 && recentClients.length > 0)
      return
    }
    try {
      const res = await fetch(`/api/clients?search=${encodeURIComponent(term)}&limit=8&picker=true`)
      const data = await res.json()
      setClientResults(data.clients || [])
      setShowClients(true)
    } catch {
      setClientResults([])
    }
  }

  const selectClient = (c) => {
    setClient(c)
    setClientSearch(c.clientName)
    setShowClients(false)
  }

  const handleSave = async () => {
    if (!client) {
      toast.error('Pick a client first')
      return
    }
    setSaving(true)
    try {
      const url = editingId ? `/api/dsc/${editingId}` : '/api/dsc'
      const method = editingId ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          type: type.trim() || null,
          dscClass: dscClass.trim() || null,
          startingDate: startingDate || null,
          validity: validity || null,
          status,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Save failed')
        return
      }
      toast.success(editingId ? 'DSC entry updated' : 'DSC entry created')
      onSaved?.(data.entry)
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      size="2xl"
      title={editingId ? 'Edit DSC' : 'New DSC'}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--background)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn btn-primary disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : null}
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <div className="space-y-4 px-5 py-4">
        {/* Client picker */}
        <div ref={clientBoxRef} className="relative">
          <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">
            Client
          </label>
          <div className="relative">
            <input
              value={clientSearch}
              onChange={e => searchClients(e.target.value)}
              onFocus={() => {
                if (clientSearch.length === 0 && recentClients.length > 0) setShowClients(true)
                else if (clientResults.length > 0) setShowClients(true)
              }}
              placeholder="Search client by name, code or GSTIN"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] pl-9 pr-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)]"
            />
            <Search size={14} className="absolute left-3 top-2.5 text-[var(--gray-500)]" />
            {client && (
              <button
                type="button"
                onClick={() => { setClient(null); setClientSearch(''); setShowClients(false) }}
                className="absolute right-2 top-2 rounded p-1 text-[var(--gray-500)] hover:text-[var(--foreground)]"
                aria-label="Clear client"
              >
                <X size={14} />
              </button>
            )}
          </div>
          {showClients && (
            <div className="absolute z-30 top-full mt-1 w-full max-h-56 overflow-y-auto rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg">
              {(clientResults.length > 0 ? clientResults : recentClients).map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectClient(c)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-[var(--primary-light)]"
                >
                  <span className="text-[var(--foreground)] truncate">{c.clientName}</span>
                  <span className="text-xs text-[var(--gray-500)] flex-shrink-0">
                    {c.clientShortCode}{c.state ? ` · ${c.state}` : ''}
                  </span>
                </button>
              ))}
              {clientResults.length === 0 && clientSearch.length >= 2 && (
                <div className="px-3 py-3 text-sm text-[var(--gray-500)]">
                  No clients match &quot;{clientSearch}&quot;
                </div>
              )}
            </div>
          )}
        </div>

        {/* Type + Class */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${fieldId}-type`} className="mb-1 block text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">
              Type
            </label>
            <input id={`${fieldId}-type`}
              value={type}
              onChange={e => setType(e.target.value)}
              placeholder="e.g. Individual, Organisation"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div>
            <label htmlFor={`${fieldId}-dscClass`} className="mb-1 block text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">
              Class
            </label>
            <input id={`${fieldId}-dscClass`}
              value={dscClass}
              onChange={e => setDscClass(e.target.value)}
              placeholder="e.g. Class 3, DGFT"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>

        {/* Starting + Validity */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${fieldId}-startingDate`} className="mb-1 block text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">
              Starting Date
            </label>
            <DateInput id={`${fieldId}-startingDate`}
              value={startingDate}
              onChange={e => setStartingDate(e.target.value)}
              placeholder="Starting Date (DD-MM-YYYY)"
              className="form-input"
            />
          </div>
          <div>
            <label htmlFor={`${fieldId}-validity`} className="mb-1 block text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">
              Validity (expiry)
            </label>
            <DateInput id={`${fieldId}-validity`}
              value={validity}
              onChange={e => setValidity(e.target.value)}
              placeholder="Validity (DD-MM-YYYY)"
              className="form-input"
            />
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">
            Status
          </label>
          <Select
            value={status}
            onChange={e => setStatus(e.target.value)}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
          >
            {STATUS_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
        </div>
      </div>
    </BottomSheet>
  )
}
