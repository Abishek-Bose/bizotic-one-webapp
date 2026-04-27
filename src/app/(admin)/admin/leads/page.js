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
  { label: 'Name', accessor: l => l.name || '' },
  { label: 'Company', accessor: l => l.company || '' },
  { label: 'Phone', accessor: l => l.phone || '' },
  { label: 'Email', accessor: l => l.email || '' },
  { label: 'Status', accessor: l => l.status || '' },
  { label: 'Assigned To', accessor: l => l.assignedTo?.name || '' },
]

const STATUS_BADGE = {
  NEW: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  CONTACTED: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  QUALIFIED: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300',
  PROPOSAL: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  NEGOTIATION: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  CONVERTED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  LOST: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
}

const STATUSES = ['', 'NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST']

export default function LeadsListPage() {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [sort, setSort] = useState({ field: '', dir: '' })
  const toast = useToast()
  const router = useRouter()
  const { user, loading: userLoading } = useUser()
  const can = useHasPermission()

  useEffect(() => {
    if (!userLoading && user && !can('leads.view')) {
      router.replace('/unauthorized')
    }
  }, [userLoading, user, can, router])

  async function fetchLeads() {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' })
      if (status) params.set('status', status)
      if (search) params.set('search', search)
      if (sort.field) { params.set('sortBy', sort.field); params.set('sortDir', sort.dir || 'asc') }
      const res = await fetch(`/api/leads?${params}`)
      const data = await res.json()
      setLeads(data.leads || [])
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchLeads() }, [page, status, search, sort])
  useEffect(() => { setPage(1) }, [status, search])

  async function handleDelete(id) {
    if (!confirm('Delete this lead?')) return
    const res = await fetch(`/api/leads/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Lead deleted')
      fetchLeads()
    } else {
      toast.error('Failed to delete')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'CRM', 'Leads']} title="Leads" count={leads.length}>
        <ExportButton columns={EXPORT_COLUMNS} rows={leads} filename="leads" title="Leads Report" />
        {can('leads.create') && (
          <Link href="/admin/leads/new" className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Create Lead
          </Link>
        )}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            placeholder="Search leads..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9"
          />
        </div>
        <FilterPills
          value={status}
          onChange={setStatus}
          options={STATUSES.map(s => ({ value: s, label: s || 'All' }))}
        />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <SortableHeader label="Name" field="name" sort={sort} onSort={setSort} />
                <SortableHeader label="Company" field="company" sort={sort} onSort={setSort} />
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Assigned To</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 7 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-24 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No leads found. Click <strong>Create Lead</strong> to add one.
                  </td>
                </tr>
              ) : (
                leads.map(l => (
                  <tr key={l.id} className="table-row">
                    <td className="px-4 py-3"><AvatarCell name={l.name} subtext={l.email} /></td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{l.company || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{l.phone || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{l.email || '—'}</td>
                    <td className="px-4 py-3">
                      <InlineStatusSelect
                        value={l.status}
                        options={STATUSES.filter(Boolean).map(s => ({
                          value: s,
                          label: s,
                          className: STATUS_BADGE[s] || '',
                        }))}
                        onChange={async (newStatus) => {
                          const res = await fetch(`/api/leads/${l.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: newStatus }),
                          })
                          if (res.ok) { toast.success('Status updated'); fetchLeads() }
                          else toast.error('Failed to update')
                        }}
                      />
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{l.assignedTo?.name || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <RowActions
                        onView={() => { window.location.href = `/admin/leads/${l.id}` }}
                        onDelete={can('leads.delete') ? () => handleDelete(l.id) : undefined}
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
