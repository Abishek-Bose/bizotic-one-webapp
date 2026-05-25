'use client'

import { useState, useEffect, useCallback } from 'react'
import { FileQuestion, Plus, X, Check, Ban } from 'lucide-react'
import { useToast } from '@/components/Toast'

const STATUS_BADGE = {
  OPEN: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  FULFILLED: 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300',
  CANCELLED: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
}

// Staff-side document-request panel for a client (create, track, cancel).
export default function DocumentRequestsPanel({ clientId }) {
  const [requests, setRequests] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', note: '', dueDate: '' })
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const load = useCallback(async () => {
    const res = await fetch(`/api/document-requests?clientId=${clientId}`)
    const data = await res.json().catch(() => ({}))
    setRequests(data.requests || [])
  }, [clientId])

  useEffect(() => { load() }, [load])

  async function create(e) {
    e.preventDefault()
    if (!form.title.trim()) return
    setSaving(true)
    try {
      const res = await fetch('/api/document-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, ...form }),
      })
      if (res.ok) {
        toast.success('Request sent to client')
        setForm({ title: '', note: '', dueDate: '' })
        setShowForm(false)
        load()
      } else {
        const d = await res.json().catch(() => ({}))
        toast.error(d.error || 'Failed to create request')
      }
    } finally {
      setSaving(false)
    }
  }

  async function cancel(id) {
    const res = await fetch('/api/document-requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) { toast.success('Request cancelled'); load() }
    else toast.error('Failed to cancel')
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
          <FileQuestion size={14} /> Document requests
        </h3>
        <button onClick={() => setShowForm((s) => !s)} className="flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline">
          {showForm ? <X size={13} /> : <Plus size={13} />} {showForm ? 'Close' : 'Request a document'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={create} className="mb-4 space-y-2 rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-3">
          <input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="What do you need? e.g. Bank statement Apr–Jun"
            className="form-input w-full text-sm"
          />
          <input
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            placeholder="Note (optional)"
            className="form-input w-full text-sm"
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              className="form-input text-sm"
            />
            <button type="submit" disabled={saving || !form.title.trim()} className="btn btn-primary text-sm disabled:opacity-50">
              {saving ? 'Sending…' : 'Send request'}
            </button>
          </div>
        </form>
      )}

      {requests.length === 0 ? (
        <p className="text-xs text-[var(--gray-500)]">No document requests yet.</p>
      ) : (
        <ul className="space-y-2">
          {requests.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--card-border)] px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--foreground)]">{r.title}</p>
                {r.fulfilledDocument && (
                  <a href={r.fulfilledDocument.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-[var(--primary)] hover:underline">
                    <Check size={12} /> {r.fulfilledDocument.fileName}
                  </a>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_BADGE[r.status]}`}>{r.status}</span>
                {r.status === 'OPEN' && (
                  <button onClick={() => cancel(r.id)} title="Cancel" className="text-[var(--gray-500)] hover:text-red-600">
                    <Ban size={13} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
