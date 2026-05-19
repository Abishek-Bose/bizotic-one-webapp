'use client'

import { useEffect, useState, useId } from 'react'
import { X } from 'lucide-react'
import Alert from '@/components/Alert'
import DateInput from '@/components/DateInput'

const LEAVE_TYPES = [
  { value: 'CASUAL', label: 'Casual' },
  { value: 'SICK', label: 'Sick' },
  { value: 'ANNUAL', label: 'Annual' },
  { value: 'UNPAID', label: 'Unpaid' },
  { value: 'OTHER', label: 'Other' },
]

export default function LeaveRequestApplyModal({ open, onClose, onSaved }) {
  const [form, setForm] = useState({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' })

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
  const fieldId = useId()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setForm({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' })
    setError('')
  }, [open])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.startDate || !form.endDate || !form.reason.trim()) {
      setError('Start date, end date and reason are required')
      return
    }
    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError('End date must be on or after start date')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/leave-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to submit')
        return
      }
      onSaved?.(data.request)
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
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between border-b border-[var(--card-border)] bg-[var(--card-bg)] px-5 py-3">
          <h2 className="text-base font-bold text-[var(--foreground)]">Apply for Leave</h2>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}

          <div>
            <label htmlFor={`${fieldId}-leaveType`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Leave Type *</label>
            <select id={`${fieldId}-leaveType`}
              value={form.leaveType}
              onChange={e => setForm({ ...form, leaveType: e.target.value })}
              className="form-input w-full"
            >
              {LEAVE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${fieldId}-startDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Start Date *</label>
              <DateInput id={`${fieldId}-startDate`}
                required
                value={form.startDate}
                onChange={e => setForm({ ...form, startDate: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-endDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">End Date *</label>
              <DateInput id={`${fieldId}-endDate`}
                required
                value={form.endDate}
                onChange={e => setForm({ ...form, endDate: e.target.value })}
                className="form-input w-full"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${fieldId}-reason`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Reason *</label>
            <textarea id={`${fieldId}-reason`}
              rows={3}
              required
              value={form.reason}
              onChange={e => setForm({ ...form, reason: e.target.value })}
              className="form-input w-full"
              placeholder="Why are you requesting leave?"
            />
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
              {submitting ? 'Submitting…' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
