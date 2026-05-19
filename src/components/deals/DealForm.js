'use client'

import { useState, useEffect, useId } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/Toast'
import Alert from '@/components/Alert'
import DateInput from '@/components/DateInput'

const STAGES = ['PROSPECTING', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'CLOSING', 'WON', 'LOST']
const PIPELINES = ['SALES', 'MARKETING', 'EMAIL', 'CHATS', 'OPERATIONAL', 'OTHER']

export default function DealForm({ initial, dealId }) {
  const router = useRouter()
  const toast = useToast()
  const [users, setUsers] = useState([])
  const fieldId = useId()
  const [clients, setClients] = useState([])
  const [form, setForm] = useState({
    name: initial?.name || '',
    value: initial?.value ?? '',
    stage: initial?.stage || 'PROSPECTING',
    pipeline: initial?.pipeline || 'SALES',
    probability: initial?.probability ?? 0,
    tags: initial?.tags || '',
    pipelineOther: initial?.pipelineOther || '',
    ownerId: initial?.ownerId || '',
    clientId: initial?.clientId || '',
    expectedCloseDate: initial?.expectedCloseDate?.slice(0, 10) || '',
    description: initial?.description || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/users?limit=200').then(r => r.json()).then(d => setUsers(d.users || []))
    fetch('/api/clients?limit=500').then(r => r.json()).then(d => setClients(d.clients || []))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.name || form.value === '' || !form.ownerId || !form.clientId) {
      setError('Name, value, owner, and client are required')
      return
    }
    if (form.pipeline === 'OTHER' && !form.pipelineOther.trim()) {
      setError('Please specify the pipeline name for "Other"')
      return
    }
    setSaving(true)
    try {
      const url = dealId ? `/api/deals/${dealId}` : '/api/deals'
      const method = dealId ? 'PUT' : 'POST'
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
      toast.success(dealId ? 'Deal updated' : 'Deal created')
      router.push(`/app/deals/${data.deal.id}`)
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
          <label htmlFor={`${fieldId}-name`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Deal Name *</label>
          <input id={`${fieldId}-name`}
            required
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label htmlFor={`${fieldId}-value`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Value (₹) *</label>
          <input id={`${fieldId}-value`}
            required
            type="number"
            step="0.01"
            value={form.value}
            onChange={e => setForm({ ...form, value: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label htmlFor={`${fieldId}-probability`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Probability (%)</label>
          <input id={`${fieldId}-probability`}
            type="number"
            min="0"
            max="100"
            value={form.probability}
            onChange={e => setForm({ ...form, probability: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label htmlFor={`${fieldId}-stage`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Stage</label>
          <select id={`${fieldId}-stage`}
            value={form.stage}
            onChange={e => setForm({ ...form, stage: e.target.value })}
            className="form-input w-full"
          >
            {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor={`${fieldId}-pipeline`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Pipeline</label>
          <select id={`${fieldId}-pipeline`}
            value={form.pipeline}
            onChange={e => setForm({ ...form, pipeline: e.target.value })}
            className="form-input w-full"
          >
            {PIPELINES.map(p => <option key={p} value={p}>{p === 'OTHER' ? 'Other' : p}</option>)}
          </select>
          {form.pipeline === 'OTHER' && (
            <input
              required
              value={form.pipelineOther}
              onChange={e => setForm({ ...form, pipelineOther: e.target.value })}
              placeholder="Enter pipeline name"
              className="form-input w-full mt-2"
            />
          )}
        </div>

        <div>
          <label htmlFor={`${fieldId}-ownerId`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Lead by *</label>
          <select id={`${fieldId}-ownerId`}
            required
            value={form.ownerId}
            onChange={e => setForm({ ...form, ownerId: e.target.value })}
            className="form-input w-full"
          >
            <option value="">Select lead by</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
          </select>
        </div>

        <div>
          <label htmlFor={`${fieldId}-clientId`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Client *</label>
          <select id={`${fieldId}-clientId`}
            required
            value={form.clientId}
            onChange={e => setForm({ ...form, clientId: e.target.value })}
            className="form-input w-full"
          >
            <option value="">Select client</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>)}
          </select>
        </div>

        <div>
          <label htmlFor={`${fieldId}-expectedCloseDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Expected Close Date</label>
          <DateInput id={`${fieldId}-expectedCloseDate`}
            value={form.expectedCloseDate}
            onChange={e => setForm({ ...form, expectedCloseDate: e.target.value })}
            className="form-input w-full"
          />
        </div>

        <div>
          <label htmlFor={`${fieldId}-tags`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Tags (comma-separated)</label>
          <input id={`${fieldId}-tags`}
            value={form.tags}
            onChange={e => setForm({ ...form, tags: e.target.value })}
            placeholder="enterprise, hot-lead, q4"
            className="form-input w-full"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${fieldId}-description`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Description</label>
          <textarea id={`${fieldId}-description`}
            rows={3}
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            className="form-input w-full"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
        <button
          type="button"
          onClick={() => router.push('/app/deals')}
          className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
        >
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn btn-primary disabled:opacity-50">
          {saving ? 'Saving…' : dealId ? 'Update Deal' : 'Create Deal'}
        </button>
      </div>
    </form>
  )
}
