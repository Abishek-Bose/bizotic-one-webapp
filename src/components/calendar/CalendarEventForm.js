'use client'

import { useState, useEffect, useId } from 'react'
import { X, Trash2 } from 'lucide-react'
import { useToast } from '@/components/Toast'

const TYPES = [
  { value: 'REMINDER', label: 'Reminder' },
  { value: 'MEETING', label: 'Meeting' },
  { value: 'TASK', label: 'Task' },
  { value: 'OTHER', label: 'Other' },
]

const REMINDER_OPTIONS = [
  { value: 0, label: 'At event time' },
  { value: 5, label: '5 min before' },
  { value: 10, label: '10 min before' },
  { value: 15, label: '15 min before' },
  { value: 30, label: '30 min before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
]

function toInputValue(d) {
  if (!d) return ''
  const date = new Date(d)
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export default function CalendarEventForm({ event, defaultDate, onClose, onSaved, onDeleted }) {
  const toast = useToast()
  const isEdit = !!event

  const defaultStart = defaultDate ? new Date(defaultDate) : new Date()
  if (!isEdit && defaultDate) {
    // Default to 9:00 AM on the selected date
    defaultStart.setHours(9, 0, 0, 0)
  }

  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'REMINDER',
    startAt: toInputValue(defaultStart),
    endAt: '',
    reminderMinutes: 15,
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
  const fieldId = useId()
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title || '',
        description: event.description || '',
        type: event.type || 'REMINDER',
        startAt: toInputValue(event.startAt),
        endAt: event.endAt ? toInputValue(event.endAt) : '',
        reminderMinutes: event.reminderMinutes ?? 15,
      })
    }
  }, [event])

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        type: form.type,
        startAt: new Date(form.startAt).toISOString(),
        endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
        reminderMinutes: Number(form.reminderMinutes),
      }
      if (isEdit) {
        // Reset notifiedAt if start time changed so alert fires again
        const startChanged = new Date(form.startAt).getTime() !== new Date(event.startAt).getTime()
        if (startChanged) body.notifiedAt = null
      }
      const url = isEdit ? `/api/calendar-events/${event.id}` : '/api/calendar-events'
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to save event')
        return
      }
      toast.success(isEdit ? 'Event updated' : 'Event created')
      onSaved(data.event)
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!isEdit) return
    if (!confirm('Delete this event?')) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/calendar-events/${event.id}`, { method: 'DELETE' })
      if (!res.ok) {
        toast.error('Failed to delete')
        return
      }
      toast.success('Event deleted')
      onDeleted?.(event.id)
    } finally {
      setDeleting(false)
    }
  }

  const inputClass = 'w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)]'
  const labelClass = 'block text-sm font-medium text-[var(--foreground)] mb-1.5'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {isEdit ? 'Edit Event' : 'Add Event'}
          </h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div>
            <label htmlFor={`${fieldId}-title`} className={labelClass}>Title <span className="text-red-500">*</span></label>
            <input id={`${fieldId}-title`}
              required
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="e.g. Team meeting"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${fieldId}-type`} className={labelClass}>Type</label>
              <select id={`${fieldId}-type`} value={form.type} onChange={e => set('type', e.target.value)} className={inputClass}>
                {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${fieldId}-reminderMinutes`} className={labelClass}>Reminder</label>
              <select id={`${fieldId}-reminderMinutes`}
                value={form.reminderMinutes}
                onChange={e => set('reminderMinutes', e.target.value)}
                className={inputClass}
              >
                {REMINDER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${fieldId}-startAt`} className={labelClass}>Starts at <span className="text-red-500">*</span></label>
              <input id={`${fieldId}-startAt`}
                required
                type="datetime-local"
                value={form.startAt}
                onChange={e => set('startAt', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-endAt`} className={labelClass}>Ends at</label>
              <input id={`${fieldId}-endAt`}
                type="datetime-local"
                value={form.endAt}
                onChange={e => set('endAt', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${fieldId}-description`} className={labelClass}>Description</label>
            <textarea id={`${fieldId}-description`}
              value={form.description}
              onChange={e => set('description', e.target.value)}
              placeholder="Optional notes"
              rows={3}
              className={inputClass}
            />
          </div>

          <div className="flex justify-between pt-3 border-t border-[var(--card-border)]">
            {isEdit ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-50"
              >
                <Trash2 size={15} /> Delete
              </button>
            ) : <span />}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEdit ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
