'use client'

import { useEffect, useState, useId } from 'react'
import { X } from 'lucide-react'
import Alert from '@/components/Alert'
import DateInput from '@/components/DateInput'

const TYPES = [
  { value: 'GAZETTED', label: 'Gazetted (National)' },
  { value: 'RESTRICTED', label: 'Restricted (Public)' },
  { value: 'COMPANY', label: 'Company' },
  { value: 'OPTIONAL', label: 'Optional (Employee Choice)' },
]

function toDateInput(d) {
  if (!d) return ''
  return new Date(d).toISOString().slice(0, 10)
}

export default function HolidayFormModal({ open, onClose, editing, onSaved }) {
  const [form, setForm] = useState({
    name: '', date: '', endDate: '', type: 'GAZETTED', locationsCsv: 'India', isActive: true, notes: '',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
  const fieldId = useId()
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        name: editing.name || '',
        date: toDateInput(editing.date),
        endDate: toDateInput(editing.endDate),
        type: editing.type || 'GAZETTED',
        locationsCsv: (editing.locations || []).join(', '),
        isActive: editing.isActive !== false,
        notes: editing.notes || '',
      })
    } else {
      setForm({ name: '', date: '', endDate: '', type: 'GAZETTED', locationsCsv: 'India', isActive: true, notes: '' })
    }
    setError('')
  }, [open, editing])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.date) {
      setError('Name and date are required')
      return
    }
    if (form.endDate && new Date(form.endDate) < new Date(form.date)) {
      setError('End date must be on or after start date')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        name: form.name.trim(),
        date: form.date,
        endDate: form.endDate || null,
        type: form.type,
        locations: form.locationsCsv.split(',').map(s => s.trim()).filter(Boolean),
        isActive: form.isActive,
        notes: form.notes || null,
      }
      const url = editing ? `/api/holidays/${editing.id}` : '/api/holidays'
      const method = editing ? 'PUT' : 'POST'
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
      onSaved?.(data.holiday)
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
          <h2 className="text-base font-bold text-[var(--foreground)]">
            {editing ? 'Edit Holiday' : 'Add Holiday'}
          </h2>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}

          <div>
            <label htmlFor={`${fieldId}-name`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Holiday Name *</label>
            <input id={`${fieldId}-name`}
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="form-input w-full"
              placeholder="e.g. Diwali"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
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
              <label htmlFor={`${fieldId}-endDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">End Date <span className="opacity-70">(multi-day)</span></label>
              <DateInput id={`${fieldId}-endDate`}
                value={form.endDate}
                onChange={e => setForm({ ...form, endDate: e.target.value })}
                className="form-input w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${fieldId}-type`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Type *</label>
              <select id={`${fieldId}-type`}
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value })}
                className="form-input w-full"
              >
                {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Status</label>
              <select
                value={form.isActive ? 'active' : 'inactive'}
                onChange={e => setForm({ ...form, isActive: e.target.value === 'active' })}
                className="form-input w-full"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={`${fieldId}-locationsCsv`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">
              Locations <span className="opacity-70">(comma-separated, e.g. India, USA)</span>
            </label>
            <input id={`${fieldId}-locationsCsv`}
              value={form.locationsCsv}
              onChange={e => setForm({ ...form, locationsCsv: e.target.value })}
              className="form-input w-full"
              placeholder="India"
            />
          </div>

          <div>
            <label htmlFor={`${fieldId}-notes`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Notes</label>
            <textarea id={`${fieldId}-notes`}
              rows={2}
              value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })}
              className="form-input w-full"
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
              {submitting ? 'Saving…' : editing ? 'Save Changes' : 'Create Holiday'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
