'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import ImportButton from '@/components/ImportButton'
import { useToast } from '@/components/Toast'
import PageHeader from '@/components/PageHeader'
import AvatarCell from '@/components/AvatarCell'
import RowActions from '@/components/RowActions'
import FilterPills from '@/components/FilterPills'
import SortableHeader from '@/components/SortableHeader'
import InlineStatusSelect from '@/components/InlineStatusSelect'
import { useHasPermission, useUser } from '@/components/UserContext'
import ResponsiveTable from '@/components/mobile/ResponsiveTable'

const EXPORT_COLUMNS = [
  { label: 'Name', accessor: l => l.name || '' },
  { label: 'Company', accessor: l => l.company || '' },
  { label: 'Phone', accessor: l => l.phone || '' },
  { label: 'Email', accessor: l => l.email || '' },
  { label: 'District', accessor: l => l.district || '' },
  { label: 'State', accessor: l => l.state || '' },
  { label: 'Status', accessor: l => l.status || '' },
  { label: 'Assigned To', accessor: l => l.assignedTo?.name || '' },
]

const IMPORT_COLUMNS = [
  { label: 'Name', key: 'name' },
  { label: 'Company', key: 'company' },
  { label: 'Phone', key: 'phone' },
  { label: 'Email', key: 'email' },
  { label: 'District', key: 'district' },
  { label: 'State', key: 'state' },
  { label: 'Status', key: 'status' },
  { label: 'Source', key: 'source' },
  { label: 'Notes', key: 'notes' },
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
  const [total, setTotal] = useState(0)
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
      setTotal(data.total || 0)
    } finally {
      setLoading(false)
    }
  }

  // Reset to page 1 when filters change — during render (not an effect), so
  // this doesn't trip the set-state-in-effect lint rule.
  const filterKey = `${status}|${search}|${sort.field}|${sort.dir}`
  const [lastFilterKey, setLastFilterKey] = useState(filterKey)
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey)
    setPage(1)
  }

  useEffect(() => { fetchLeads() }, [page, status, search, sort])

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
        {can('leads.create') && (
          <ImportButton
            columns={IMPORT_COLUMNS}
            filename="leads"
            onImport={async (rows) => {
              const res = await fetch('/api/leads/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rows }),
              })
              const data = await res.json()
              if (res.ok) {
                toast.success(
                  `Imported ${data.created} lead${data.created === 1 ? '' : 's'}` +
                  (data.skipped ? `, skipped ${data.skipped} without a name` : ''),
                )
                fetchLeads()
              } else {
                toast.error(data.error || 'Import failed')
              }
            }}
          />
        )}
        <ExportButton columns={EXPORT_COLUMNS} rows={leads} filename="leads" title="Leads Report" />
        {can('leads.create') && (
          <Link href="/app/leads/new" className="flex items-center gap-2 btn btn-primary">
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

      <ResponsiveTable
        rows={leads}
        rowKey={l => l.id}
        loading={loading}
        columns={[
          {
            key: 'name', primary: true,
            label: <SortableHeader bare field="name" sort={sort} onSort={setSort}>Name</SortableHeader>,
            cell: l => <AvatarCell name={l.name} subtext={l.email} />,
          },
          {
            key: 'company', subtitle: true,
            label: <SortableHeader bare field="company" sort={sort} onSort={setSort}>Company</SortableHeader>,
            cell: l => l.company || '—',
            className: 'text-[var(--gray-500)]',
          },
          { key: 'phone', label: 'Phone', cell: l => l.phone || '—', className: 'text-[var(--gray-500)]' },
          { key: 'email', label: 'Email', cell: l => l.email || '—', className: 'text-[var(--gray-500)]' },
          { key: 'district', label: 'District', cell: l => l.district || '—', className: 'text-[var(--gray-500)]' },
          { key: 'state', label: 'State', cell: l => l.state || '—', className: 'text-[var(--gray-500)]' },
          {
            key: 'status', label: 'Status',
            cell: l => (
              <InlineStatusSelect
                value={l.status}
                options={STATUSES.filter(Boolean).map(s => ({ value: s, label: s, className: STATUS_BADGE[s] || '' }))}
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
            ),
          },
          { key: 'assignedTo', label: 'Assigned To', cell: l => l.assignedTo?.name || '—', className: 'text-[var(--gray-500)]' },
        ]}
        actions={l => (
          <RowActions
            onView={() => { window.location.href = `/app/leads/${l.id}` }}
            onDelete={can('leads.delete') ? () => handleDelete(l.id) : undefined}
          />
        )}
        emptyState={(
          <div className="card px-4 py-12 text-center text-sm text-[var(--gray-500)]">
            No leads found. Click <strong>Create Lead</strong> to add one.
          </div>
        )}
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={15} />
    </div>
  )
}
