'use client'

import { useState, useEffect, useId } from 'react'
import { X } from 'lucide-react'
import Alert from '@/components/Alert'

export default function ConvertLeadModal({ open, onClose, leadId, onConverted }) {
  const [bdms, setBdms] = useState([])

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
  const fieldId = useId()
  const [form, setForm] = useState({
    clientShortCode: '',
    bdmId: '',
    billingAddress: '',
    gstin: '',
    state: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    fetch('/api/users?role=bdm&limit=200')
      .then(r => r.json())
      .then(d => setBdms(d.users || []))
      .catch(() => {})
  }, [open])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.clientShortCode || !form.bdmId) {
      setError('Client short code and BDM are required')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch(`/api/leads/${leadId}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to convert')
        return
      }
      onConverted?.(data)
      handleClose()
    } catch {
      setError('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  function handleClose() {
    setForm({ clientShortCode: '', bdmId: '', billingAddress: '', gstin: '', state: '' })
    setError('')
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3">
          <h2 className="text-base font-bold text-[var(--foreground)]">Convert Lead to Client</h2>
          <button onClick={handleClose} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}

          <div>
            <label htmlFor={`${fieldId}-clientShortCode`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Client Short Code *</label>
            <input id={`${fieldId}-clientShortCode`}
              required
              value={form.clientShortCode}
              onChange={e => setForm({ ...form, clientShortCode: e.target.value })}
              placeholder="e.g. C0042"
              className="form-input w-full"
            />
          </div>

          <div>
            <label htmlFor={`${fieldId}-bdmId`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Assign BDM *</label>
            <select id={`${fieldId}-bdmId`}
              required
              value={form.bdmId}
              onChange={e => setForm({ ...form, bdmId: e.target.value })}
              className="form-input w-full"
            >
              <option value="">Select BDM</option>
              {bdms.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${fieldId}-gstin`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">GSTIN</label>
              <input id={`${fieldId}-gstin`}
                value={form.gstin}
                onChange={e => setForm({ ...form, gstin: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-state`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">State</label>
              <input id={`${fieldId}-state`}
                value={form.state}
                onChange={e => setForm({ ...form, state: e.target.value })}
                className="form-input w-full"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${fieldId}-billingAddress`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Billing Address</label>
            <textarea id={`${fieldId}-billingAddress`}
              rows={2}
              value={form.billingAddress}
              onChange={e => setForm({ ...form, billingAddress: e.target.value })}
              className="form-input w-full"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn btn-primary disabled:opacity-50">
              {submitting ? 'Converting…' : 'Convert to Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
