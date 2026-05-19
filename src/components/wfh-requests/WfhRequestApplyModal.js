'use client'

import { useEffect, useState, useId } from 'react'
import Alert from '@/components/Alert'
import DateInput from '@/components/DateInput'
import BottomSheet from '@/components/mobile/BottomSheet'

export default function WfhRequestApplyModal({ open, onClose, onSaved }) {
  const [form, setForm] = useState({ startDate: '', endDate: '', reason: '' })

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
    setForm({ startDate: '', endDate: '', reason: '' })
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
      const res = await fetch('/api/wfh-requests', {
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

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      size="lg"
      title="Request Work From Home"
      footer={(
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
          >
            Cancel
          </button>
          <button type="submit" form="apply-wfh-form" disabled={submitting} className="btn btn-primary disabled:opacity-50">
            {submitting ? 'Submitting…' : 'Submit Request'}
          </button>
        </>
      )}
    >
      <form id="apply-wfh-form" onSubmit={handleSubmit} className="space-y-4 p-5">
        {error && <Alert variant="danger">{error}</Alert>}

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
            placeholder="Why do you need to work from home on these days?"
          />
        </div>
      </form>
    </BottomSheet>
  )
}
