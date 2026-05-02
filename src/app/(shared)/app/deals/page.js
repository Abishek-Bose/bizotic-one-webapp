'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import { useToast } from '@/components/Toast'
import PageHeader from '@/components/PageHeader'
import AvatarCell from '@/components/AvatarCell'
import RowActions from '@/components/RowActions'
import FilterPills from '@/components/FilterPills'
import SortableHeader from '@/components/SortableHeader'
import InlineStatusSelect from '@/components/InlineStatusSelect'
import { useHasPermission, useUser } from '@/components/UserContext'

const EXPORT_COLUMNS = [
  { label: 'Name', accessor: d => d.name || '' },
  { label: 'Stage', accessor: d => d.stage || '' },
  { label: 'Pipeline', accessor: d => pipelineLabel(d) },
  { label: 'Value', accessor: d => d.value ?? 0 },
  { label: 'Owner', accessor: d => d.owner?.name || '' },
  { label: 'Client', accessor: d => d.client?.clientName || '' },
  { label: 'Expected Close', accessor: d => d.expectedCloseDate ? new Date(d.expectedCloseDate).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '' },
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
const PIPELINES = ['', 'SALES', 'MARKETING', 'EMAIL', 'CHATS', 'OPERATIONAL', 'OTHER']

function pipelineLabel(d) {
  if (!d) return ''
  return d.pipeline === 'OTHER' ? (d.pipelineOther || 'Other') : (d.pipeline || '')
}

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
  const [sort, setSort] = useState({ field: '', dir: '' })
  const toast = useToast()
  const router = useRouter()
  const { user, loading: userLoading } = useUser()
  const can = useHasPermission()

  // Page-level guard — bookmarked URL kicks unauthorised users out.
  useEffect(() => {
    if (!userLoading && user && !can('deals.view')) {
      router.replace('/unauthorized')
    }
  }, [userLoading, user, can, router])

  async function fetchDeals() {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' })
      if (sort.field) { params.set('sortBy', sort.field); params.set('sortDir', sort.dir || 'asc') }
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

  useEffect(() => { fetchDeals() }, [page, stage, pipeline, search, sort])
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
      <PageHeader breadcrumb={['Home', 'CRM', 'Deals']} title="Deals" count={deals.length}>
        <ExportButton columns={EXPORT_COLUMNS} rows={deals} filename="deals" title="Deals Report" />
        {can('deals.create') && (
          <Link href="/app/deals/new" className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Create Deal
          </Link>
        )}
      </PageHeader>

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
        <FilterPills
          value={stage}
          onChange={setStage}
          options={STAGES.map(s => ({ value: s, label: s || 'All Stages' }))}
        />
        <select value={pipeline} onChange={e => setPipeline(e.target.value)} className="form-input w-44! flex-none">
          {PIPELINES.map(p => <option key={p} value={p}>{p === 'OTHER' ? 'Other' : (p || 'All Pipelines')}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <SortableHeader label="Name" field="name" sort={sort} onSort={setSort} />
                <th className="px-4 py-3 text-left">Stage</th>
                <th className="px-4 py-3 text-left">Pipeline</th>
                <SortableHeader label="Value" field="value" sort={sort} onSort={setSort} align="right" />
                <th className="px-4 py-3 text-left">Owner</th>
                <th className="px-4 py-3 text-left">Client</th>
                <SortableHeader label="Close Date" field="expectedCloseDate" sort={sort} onSort={setSort} />
                <th className="px-4 py-3 text-right">Actions</th>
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
                      <InlineStatusSelect
                        value={d.stage}
                        options={STAGES.filter(Boolean).map(s => ({
                          value: s,
                          label: s,
                          className: STAGE_BADGE[s] || '',
                        }))}
                        onChange={async (newStage) => {
                          const res = await fetch(`/api/deals/${d.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ stage: newStage }),
                          })
                          if (res.ok) { toast.success('Stage updated'); fetchDeals() }
                          else toast.error('Failed to update')
                        }}
                      />
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{pipelineLabel(d)}</td>
                    <td className="px-4 py-3 text-right text-[var(--foreground)]">{formatINR(d.value)}</td>
                    <td className="px-4 py-3"><AvatarCell name={d.owner?.name} subtext={d.owner?.email} /></td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.client?.clientName || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">
                      {d.expectedCloseDate ? new Date(d.expectedCloseDate).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RowActions
                        onView={() => { window.location.href = `/app/deals/${d.id}` }}
                        onDelete={can('deals.delete') ? () => handleDelete(d.id) : undefined}
                      />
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
