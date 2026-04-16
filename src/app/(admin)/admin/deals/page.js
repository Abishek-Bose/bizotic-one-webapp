'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import { useToast } from '@/components/Toast'

const EXPORT_COLUMNS = [
  { label: 'Name', accessor: d => d.name || '' },
  { label: 'Stage', accessor: d => d.stage || '' },
  { label: 'Pipeline', accessor: d => d.pipeline || '' },
  { label: 'Value', accessor: d => d.value ?? 0 },
  { label: 'Owner', accessor: d => d.owner?.name || '' },
  { label: 'Client', accessor: d => d.client?.clientName || '' },
  { label: 'Expected Close', accessor: d => d.expectedCloseDate ? new Date(d.expectedCloseDate).toLocaleDateString('en-GB') : '' },
]

const STAGE_BADGE = {
  PROSPECTING: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  QUALIFICATION: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  PROPOSAL: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  NEGOTIATION: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  CLOSING: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300',
  WON: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  LOST: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
}

const STAGES = ['', 'PROSPECTING', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'CLOSING', 'WON', 'LOST']
const PIPELINES = ['', 'SALES', 'MARKETING', 'EMAIL', 'CHATS', 'OPERATIONAL']

function formatINR(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
}

export default function DealsListPage() {
  const [deals, setDeals] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [stage, setStage] = useState('')
  const [pipeline, setPipeline] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchDeals() {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' })
      if (stage) params.set('stage', stage)
      if (pipeline) params.set('pipeline', pipeline)
      if (search) params.set('search', search)
      const res = await fetch(`/api/deals?${params}`)
      const data = await res.json()
      setDeals(data.deals || [])
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDeals() }, [page, stage, pipeline, search])
  useEffect(() => { setPage(1) }, [stage, pipeline, search])

  async function handleDelete(id) {
    if (!confirm('Delete this deal?')) return
    const res = await fetch(`/api/deals/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Deal deleted')
      fetchDeals()
    } else {
      toast.error('Failed to delete')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-[var(--foreground)]">Deals</h1>
        <div className="flex items-center gap-2">
          <ExportButton columns={EXPORT_COLUMNS} rows={deals} filename="deals" title="Deals Report" />
          <Link href="/admin/deals/new" className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Create Deal
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            placeholder="Search deals..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9"
          />
        </div>
        <select value={stage} onChange={e => setStage(e.target.value)} className="form-input">
          {STAGES.map(s => <option key={s} value={s}>{s || 'All Stages'}</option>)}
        </select>
        <select value={pipeline} onChange={e => setPipeline(e.target.value)} className="form-input">
          {PIPELINES.map(p => <option key={p} value={p}>{p || 'All Pipelines'}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Stage</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Pipeline</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Value</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Owner</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Client</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Close Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[var(--gray-500)]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 8 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-24 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : deals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No deals found. Click <strong>Create Deal</strong> to add one.
                  </td>
                </tr>
              ) : (
                deals.map(d => (
                  <tr key={d.id} className="table-row">
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{d.name}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STAGE_BADGE[d.stage] || ''}`}>
                        {d.stage}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.pipeline}</td>
                    <td className="px-4 py-3 text-right text-[var(--foreground)]">{formatINR(d.value)}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.owner?.name || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.client?.clientName || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">
                      {d.expectedCloseDate ? new Date(d.expectedCloseDate).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/deals/${d.id}`} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]">
                          <Pencil size={14} />
                        </Link>
                        <button onClick={() => handleDelete(d.id)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
