'use client'

/**
 * Generic table for the lightweight GST workflow trackers
 * (registration, cancel, form 10). Each consumer page passes a `config` that
 * declares the API endpoint, the table columns, the form fields, and the
 * allowed statuses.
 *
 * The status field is rendered as a colored pill regardless of which workflow
 * uses it; STATUS_BADGE/STATUS_ROW_TINT below cover every status across all
 * three trackers.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import PageHeader from '@/components/PageHeader'
import ConfirmDialog from '@/components/ConfirmDialog'

// Client → form-field mapping when a suggestion is picked. Only fills the
// target field if it's currently empty so we don't overwrite user input.
const CLIENT_AUTOFILL = [
  { from: 'clientName', to: 'clientName', overwrite: true },
  { from: 'phone',      to: 'mobileNo' },
  { from: 'email',      to: 'email' },
  { from: 'gstin',      to: 'gstNo' },
  { from: 'state',      to: 'state' },
]

function ClientAutocompleteField({ name, defaultValue, required, placeholder, formRef }) {
  const [value, setValue] = useState(defaultValue || '')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const wrapperRef = useRef(null)
  const debounceRef = useRef(null)

  useEffect(() => {
    function onClick(e) {
      if (!wrapperRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  function search(term) {
    clearTimeout(debounceRef.current)
    if (!term || term.trim().length < 2) {
      setResults([])
      setOpen(false)
      return
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/clients?search=${encodeURIComponent(term.trim())}&limit=8`)
        const data = await res.json()
        setResults(data.clients || [])
        setOpen(true)
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 200)
  }

  function pick(client) {
    const form = formRef?.current
    setValue(client.clientName || '')
    setOpen(false)
    setResults([])
    if (!form) return
    for (const { from, to, overwrite } of CLIENT_AUTOFILL) {
      const input = form.elements.namedItem(to)
      if (!input) continue
      const incoming = client[from]
      if (incoming == null || incoming === '') continue
      if (!overwrite && input.value && input.value.trim() !== '') continue
      input.value = String(incoming)
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <input
        type="text"
        name={name}
        required={required}
        value={value}
        onChange={e => { setValue(e.target.value); search(e.target.value) }}
        onFocus={() => { if (results.length > 0) setOpen(true) }}
        placeholder={placeholder}
        autoComplete="off"
        className="form-input w-full"
      />
      {open && (results.length > 0 || loading) && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg">
          {loading && <li className="px-3 py-2 text-xs text-[var(--gray-500)]">Searching…</li>}
          {results.map(c => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => pick(c)}
                className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left text-sm hover:bg-[var(--primary-light)]"
              >
                <span className="font-medium text-[var(--foreground)]">{c.clientName}</span>
                <span className="text-xs text-[var(--gray-500)]">
                  {[c.clientShortCode, c.gstin, c.phone].filter(Boolean).join(' · ') || '—'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const STATUS_BADGE = {
  // Registration
  PENDING:               'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  ARN_GENERATED:         'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  APPROVED:              'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  REJECTED:              'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  CLARIFICATION_SOUGHT:  'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  // Cancel-specific
  REQUESTED:             'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  CANCELLED:             'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  REVOKED:               'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  // Form 10
  FILED:                 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
}

const STATUS_ROW_TINT = {
  PENDING:               'bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-950/30',
  REQUESTED:             'bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-950/30',
  ARN_GENERATED:         'bg-blue-50/70 hover:bg-blue-50 dark:bg-blue-950/30',
  APPROVED:              'bg-green-50/70 hover:bg-green-50 dark:bg-green-950/30',
  FILED:                 'bg-green-50/70 hover:bg-green-50 dark:bg-green-950/30',
  REJECTED:              'bg-red-50/70 hover:bg-red-50 dark:bg-red-950/30',
  CANCELLED:             'bg-red-50/70 hover:bg-red-50 dark:bg-red-950/30',
  REVOKED:               'bg-blue-50/70 hover:bg-blue-50 dark:bg-blue-950/30',
  CLARIFICATION_SOUGHT:  'bg-orange-50/70 hover:bg-orange-50 dark:bg-orange-950/30',
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
}

export default function GstWorkflowTable({ config, readOnly = false }) {
  const { title, breadcrumb, apiBase, statuses, columns, fields } = config
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const formRef = useRef(null)
  const toast = useToast()

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      const res = await fetch(`${apiBase}?${params}`)
      // Tolerate non-JSON error responses (e.g. when the dev server hasn't
      // restarted after a Prisma schema change and the route returns HTML).
      const text = await res.text()
      let data = {}
      try { data = text ? JSON.parse(text) : {} } catch { data = {} }
      if (!res.ok) {
        toast.error(data.error || `Failed to load (HTTP ${res.status})`)
        setEntries([])
        setTotalPages(1)
        return
      }
      setEntries(data.entries || [])
      setTotalPages(data.totalPages || 1)
    } catch (err) {
      toast.error(err.message || 'Network error')
      setEntries([])
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [apiBase, page, search, statusFilter, toast])

  useEffect(() => { fetchEntries() }, [fetchEntries])
  useEffect(() => { setPage(1) }, [search, statusFilter])

  function handleDelete(id) { setConfirmDeleteId(id) }
  async function confirmDeleteWorkflow() {
    if (!confirmDeleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`${apiBase}/${confirmDeleteId}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Entry deleted')
        setConfirmDeleteId(null)
        fetchEntries()
      } else {
        toast.error('Failed to delete')
      }
    } finally {
      setDeleting(false)
    }
  }

  function handleEdit(row) { setEditing(row); setShowForm(true) }
  function handleAdd() { setEditing(null); setShowForm(true) }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const fd = new FormData(e.target)
    const body = {}
    for (const f of fields) {
      const v = fd.get(f.name)
      body[f.name] = v === '' ? null : v
    }
    const url = editing ? `${apiBase}/${editing.id}` : apiBase
    const method = editing ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || 'Save failed')
      setSaving(false)
      return
    }
    toast.success(editing ? 'Entry updated' : 'Entry created')
    setShowForm(false)
    setEditing(null)
    fetchEntries()
    setSaving(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={breadcrumb} title={title}>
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
            placeholder="Search client / GST / ARN / mobile..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9"
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-input w-48 flex-none">
          <option value="">All Statuses</option>
          {statuses.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                {columns.map(col => (
                  <th key={col.key} className="px-4 py-3 text-left">{col.label}</th>
                ))}
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: columns.length + 1 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-20 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No entries yet. Click <strong>Add Entry</strong> to create one.
                  </td>
                </tr>
              ) : (
                entries.map(row => (
                  <tr key={row.id} className={`table-row ${STATUS_ROW_TINT[row.status] || ''}`}>
                    {columns.map(col => (
                      <td key={col.key} className={`px-4 py-3 ${col.cellClassName || 'text-[var(--gray-500)]'}`}>
                        {col.render
                          ? col.render(row)
                          : col.type === 'date'
                            ? formatDate(row[col.key])
                            : col.type === 'status'
                              ? <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[row.status] || ''}`}>{row.status?.replace(/_/g, ' ')}</span>
                              : (row[col.key] || '—')}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      {!readOnly && (
                        <div className="flex justify-end gap-1">
                          <button onClick={() => handleEdit(row)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => handleDelete(row.id)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950">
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

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="card w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-[var(--card-border)]">
              <h2 className="text-lg font-bold text-[var(--foreground)]">
                {editing ? `Edit ${title}` : `Add ${title}`}
              </h2>
              <button onClick={() => { setShowForm(false); setEditing(null) }} className="text-[var(--gray-500)] hover:text-[var(--foreground)]">
                <X size={20} />
              </button>
            </div>
            <form ref={formRef} onSubmit={handleSubmit} className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {fields.map(f => {
                const defaultValue = editing
                  ? (f.type === 'date' && editing[f.name]
                      ? new Date(editing[f.name]).toISOString().slice(0, 10)
                      : (editing[f.name] ?? ''))
                  : ''
                return (
                  <div key={f.name} className={f.fullWidth ? 'sm:col-span-2' : ''}>
                    <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                      {f.label}{f.required && ' *'}
                    </label>
                    {f.name === 'clientName' ? (
                      <ClientAutocompleteField
                        name={f.name}
                        defaultValue={defaultValue}
                        required={f.required}
                        placeholder={f.placeholder}
                        formRef={formRef}
                      />
                    ) : f.type === 'select' ? (
                      <select name={f.name} required={f.required} defaultValue={defaultValue} className="form-input w-full">
                        {!f.required && <option value="">—</option>}
                        {f.options.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                      </select>
                    ) : f.type === 'textarea' ? (
                      <textarea name={f.name} defaultValue={defaultValue} rows={3} className="form-input w-full" />
                    ) : (
                      <input
                        type={f.type === 'date' ? 'date' : 'text'}
                        name={f.name}
                        required={f.required}
                        defaultValue={defaultValue}
                        placeholder={f.placeholder}
                        className={`form-input w-full ${f.mono ? 'font-mono uppercase' : ''}`}
                      />
                    )}
                  </div>
                )
              })}
              <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
                <button type="button" onClick={() => { setShowForm(false); setEditing(null) }} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn btn-primary">
                  {saving ? 'Saving…' : (editing ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDeleteId}
        title="Delete entry"
        message="Delete this entry? This cannot be undone."
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDeleteWorkflow}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  )
}
