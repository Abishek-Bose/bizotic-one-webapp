'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/Toast'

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
    status: initial?.status || 'NEW',
    source: initial?.source || '',
    notes: initial?.notes || '',
    assignedToId: initial?.assignedToId || '',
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
      router.push(`/admin/leads/${data.lead.id}`)
      router.refresh()
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card card-body space-y-4">
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
          {error}
        </p>
      )}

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
            onChange={e => setForm({ ...form, assignedToId: e.target.value })}
            className="form-input w-full"
          >
            <option value="">Unassigned</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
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
          onClick={() => router.push('/admin/leads')}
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
