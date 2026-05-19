'use client'

import { useState, useEffect, useId } from 'react'
import { X } from 'lucide-react'
import Alert from '@/components/Alert'
import DateInput from '@/components/DateInput'

const STATUSES = [
  { value: 'SUSPEND', label: 'Suspend' },
  { value: 'BY_DEPARTMENT', label: 'By Department' },
]

function toDateInput(d) {
  if (!d) return ''
  return new Date(d).toISOString().slice(0, 10)
}

export default function GstSuspendFormModal({ open, onClose, editing, onSaved }) {
  const [clients, setClients] = useState([])

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
  const fieldId = useId()
  const [form, setForm] = useState({
    clientId: '',
    clientName: '',
    firmName: '',
    gstNo: '',
    mobileNo: '',
    date: '',
    suspendedDate: '',
    status: 'SUSPEND',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    fetch('/api/accounting-clients?limit=500').then(r => r.json()).then(d => setClients(d.clients || []))
  }, [open])

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        clientId: editing.accountingClientId || editing.clientId || '',
        clientName: editing.clientName || '',
        firmName: editing.firmName || '',
        gstNo: editing.gstNo || '',
        mobileNo: editing.mobileNo || '',
        date: toDateInput(editing.date),
        suspendedDate: toDateInput(editing.suspendedDate),
        status: editing.status || 'SUSPEND',
        notes: editing.notes || '',
      })
    } else {
      setForm({
        clientId: '',
        clientName: '',
        firmName: '',
        gstNo: '',
        mobileNo: '',
        date: '',
        suspendedDate: '',
        status: 'SUSPEND',
        notes: '',
      })
    }
    setError('')
  }, [open, editing])

  // Auto-fill from the selected accounting client (gstDetail holds firmName).
  function handleClientPick(clientId) {
    if (!clientId) {
      setForm(f => ({ ...f, clientId: '' }))
      return
    }
    const client = clients.find(c => c.id === clientId)
    if (!client) return
    setForm(f => ({
      ...f,
      clientId,
      clientName: f.clientName || client.clientName || '',
      firmName: f.firmName || client.gstDetail?.firmName || '',
      gstNo: f.gstNo || client.gstin || '',
      mobileNo: f.mobileNo || client.phone || '',
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.clientName || !form.date) {
      setError('Client Name and Date are required')
      return
    }
    setSubmitting(true)
    try {
      const url = editing ? `/api/gst-suspend/${editing.id}` : '/api/gst-suspend'
      const method = editing ? 'PUT' : 'POST'
      // clientId in the form refers to an AccountingClient; remap before sending.
      const payload = { ...form }
      if (form.clientId) {
        payload.accountingClientId = form.clientId
        delete payload.clientId
      }
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to save')
        return
      }
      onSaved?.(data.entry)
      onClose()
    } catch {
      setError('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between border-b border-[var(--card-border)] bg-[var(--card-bg)] px-5 py-3">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            {editing ? 'Edit Suspend Entry' : 'Add Suspend Entry'}
          </h2>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}

          <div>
            <label htmlFor={`${fieldId}-clientId`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Link Existing Client (optional — auto-fills fields)</label>
            <select id={`${fieldId}-clientId`}
              value={form.clientId}
              onChange={e => handleClientPick(e.target.value)}
              className="form-input w-full"
            >
              <option value="">— No link (manual entry) —</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${fieldId}-clientName`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Client Name *</label>
              <input id={`${fieldId}-clientName`}
                required
                value={form.clientName}
                onChange={e => setForm({ ...form, clientName: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-firmName`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Firm Name</label>
              <input id={`${fieldId}-firmName`}
                value={form.firmName}
                onChange={e => setForm({ ...form, firmName: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-gstNo`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">GST No.</label>
              <input id={`${fieldId}-gstNo`}
                value={form.gstNo}
                onChange={e => setForm({ ...form, gstNo: e.target.value })}
                className="form-input w-full font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-mobileNo`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Mobile No.</label>
              <input id={`${fieldId}-mobileNo`}
                value={form.mobileNo}
                onChange={e => setForm({ ...form, mobileNo: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-date`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Date *</label>
              <DateInput id={`${fieldId}-date`}
                required
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-suspendedDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Suspended Date</label>
              <DateInput id={`${fieldId}-suspendedDate`}
                value={form.suspendedDate}
                onChange={e => setForm({ ...form, suspendedDate: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-status`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Status *</label>
              <select id={`${fieldId}-status`}
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value })}
                className="form-input w-full"
              >
                {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${fieldId}-notes`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Notes</label>
              <textarea id={`${fieldId}-notes`}
                rows={2}
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                className="form-input w-full"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn btn-primary disabled:opacity-50">
              {submitting ? 'Saving…' : editing ? 'Update Entry' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
