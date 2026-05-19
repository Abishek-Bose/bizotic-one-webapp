'use client'

import { useState, useEffect, useMemo, useId } from 'react'
import { X } from 'lucide-react'
import Alert from '@/components/Alert'
import DateInput from '@/components/DateInput'

const ACTIONS = [
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'REPLY', label: 'Reply' },
  { value: 'IS_DEPARTMENT', label: 'Is Department' },
  { value: 'NOTICE', label: 'Notice' },
  { value: 'HEARING', label: 'Hearing' },
  { value: 'DROP', label: 'Drop' },
  { value: 'OTHER', label: 'Other' },
]

function toDateInput(d) {
  if (!d) return ''
  return new Date(d).toISOString().slice(0, 10)
}

export default function GstNoticeFormModal({ open, onClose, editing, onSaved }) {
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
    year: '',
    month: '',
    noticeDate: '',
    noticeType: '',
    lastReplyDate: '',
    action: 'NOTICE',
    actionOther: '',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const yearOptions = useMemo(() => {
    const opts = []
    for (let y = 2017; y <= 2050; y++) opts.push(y)
    return opts
  }, [])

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
        year: editing.year ? String(editing.year) : '',
        month: editing.month || '',
        noticeDate: toDateInput(editing.noticeDate),
        noticeType: editing.noticeType || '',
        lastReplyDate: toDateInput(editing.lastReplyDate),
        action: editing.action || 'NOTICE',
        actionOther: editing.actionOther || '',
        notes: editing.notes || '',
      })
    } else {
      setForm({
        clientId: '',
        clientName: '',
        firmName: '',
        gstNo: '',
        mobileNo: '',
        year: '',
        month: '',
        noticeDate: '',
        noticeType: '',
        lastReplyDate: '',
        action: 'NOTICE',
        actionOther: '',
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
    if (!form.clientName || !form.year) {
      setError('Client Name and Year are required')
      return
    }
    if (form.action === 'OTHER' && !form.actionOther.trim()) {
      setError('Please specify the "Other" action')
      return
    }
    setSubmitting(true)
    try {
      const url = editing ? `/api/gst-notice/${editing.id}` : '/api/gst-notice'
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
            {editing ? 'Edit GST Notice' : 'Add GST Notice'}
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
              <label htmlFor={`${fieldId}-year`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Year *</label>
              <select id={`${fieldId}-year`}
                required
                value={form.year}
                onChange={e => setForm({ ...form, year: e.target.value })}
                className="form-input w-full"
              >
                <option value="">Select year</option>
                {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${fieldId}-month`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Month</label>
              <input id={`${fieldId}-month`}
                value={form.month}
                onChange={e => setForm({ ...form, month: e.target.value })}
                placeholder="e.g. April"
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-noticeDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Notice Date</label>
              <DateInput id={`${fieldId}-noticeDate`}
                value={form.noticeDate}
                onChange={e => setForm({ ...form, noticeDate: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-noticeType`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Notice Type</label>
              <input id={`${fieldId}-noticeType`}
                value={form.noticeType}
                onChange={e => setForm({ ...form, noticeType: e.target.value })}
                placeholder="e.g. ASMT-10"
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-lastReplyDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Last Date of Reply</label>
              <DateInput id={`${fieldId}-lastReplyDate`}
                value={form.lastReplyDate}
                onChange={e => setForm({ ...form, lastReplyDate: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-action`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Action</label>
              <select id={`${fieldId}-action`}
                value={form.action}
                onChange={e => setForm({ ...form, action: e.target.value })}
                className="form-input w-full"
              >
                {ACTIONS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
              </select>
            </div>
            {form.action === 'OTHER' && (
              <div className="sm:col-span-2">
                <label htmlFor={`${fieldId}-actionOther`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Specify Other Action *</label>
                <input id={`${fieldId}-actionOther`}
                  required
                  value={form.actionOther}
                  onChange={e => setForm({ ...form, actionOther: e.target.value })}
                  className="form-input w-full"
                />
              </div>
            )}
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
