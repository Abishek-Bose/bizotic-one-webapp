'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/Toast'
import Alert from '@/components/Alert'
import DateInput from '@/components/DateInput'

const STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST']

export default function LeadForm({ initial, leadId }) {
  const router = useRouter()
  const toast = useToast()
  const [users, setUsers] = useState([])
  const [form, setForm] = useState({
    name: initial?.name || '',
    company: initial?.company || '',
    phone: initial?.phone || '',
    email: initial?.email || '',
    district: initial?.district || '',
    state: initial?.state || '',
    status: initial?.status || 'NEW',
    source: initial?.source || '',
    notes: initial?.notes || '',
    assignedToId: initial?.assignedToId || '',
    assignedAt: initial?.assignedAt ? String(initial.assignedAt).slice(0, 10) : '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/users?limit=200').then(r => r.json()).then(d => setUsers(d.users || []))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.name) {
      setError('Name is required')
      return
    }
    setSaving(true)
    try {
      const url = leadId ? `/api/leads/${leadId}` : '/api/leads'
      const method = leadId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to save')
        return
      }
      toast.success(leadId ? 'Lead updated' : 'Lead created')
      router.push(`/app/leads/${data.lead.id}`)
      router.refresh()
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card card-body space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Lead Name *</label>
          <input
            required
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Company</label>
          <input
            value={form.company}
            onChange={e => setForm({ ...form, company: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Phone</label>
          <input
            value={form.phone}
            onChange={e => setForm({ ...form, phone: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">District</label>
          <input
            value={form.district}
            onChange={e => setForm({ ...form, district: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">State</label>
          <input
            value={form.state}
            onChange={e => setForm({ ...form, state: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Status</label>
          <select
            value={form.status}
            onChange={e => setForm({ ...form, status: e.target.value })}
            className="form-input w-full"
          >
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Source</label>
          <input
            value={form.source}
            onChange={e => setForm({ ...form, source: e.target.value })}
            placeholder="Website, Referral, Cold Call..."
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Assigned To</label>
          <select
            value={form.assignedToId}
            onChange={e => {
              const next = e.target.value
              setForm(prev => ({
                ...prev,
                assignedToId: next,
                assignedAt: next
                  ? (prev.assignedAt || new Date().toISOString().slice(0, 10))
                  : '',
              }))
            }}
            className="form-input w-full"
          >
            <option value="">Unassigned</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Date of Assigned</label>
          <DateInput
            value={form.assignedAt}
            onChange={e => setForm({ ...form, assignedAt: e.target.value })}
            disabled={!form.assignedToId}
            className="form-input w-full"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Notes</label>
          <textarea
            rows={3}
            value={form.notes}
            onChange={e => setForm({ ...form, notes: e.target.value })}
            className="form-input w-full"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
        <button
          type="button"
          onClick={() => router.push('/app/leads')}
          className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
        >
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn btn-primary disabled:opacity-50">
          {saving ? 'Saving…' : leadId ? 'Update Lead' : 'Create Lead'}
        </button>
      </div>
    </form>
  )
}
