'use client'

import { useState, useEffect } from 'react'
import { Search } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const EXPORT_COLUMNS = [
  { label: 'Client Name', accessor: c => c.clientName },
  { label: 'Short Code', accessor: c => c.clientShortCode },
  { label: 'Projects', accessor: c => c._count?.tasks || 0 },
  { label: 'Invoices', accessor: c => c._count?.invoices || 0 },
  { label: 'Revenue', accessor: c => c.totalRevenue || 0 },
]

export default function BdmClientsPage() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  async function fetchClients() {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('limit', '10')
    const res = await fetch(`/api/clients?${params}`)
    const data = await res.json()
    setClients(data.clients || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  useEffect(() => { fetchClients() }, [search, page])
  useEffect(() => { setPage(1) }, [search])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-32 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonTable rows={4} cols={5} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">My Clients</h1>
        <div className="flex items-center gap-3">
        <ExportButton columns={EXPORT_COLUMNS} rows={clients} filename="my-clients" title="My Clients Report" />
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
          <input
            placeholder="Search name or code..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 w-56 placeholder-zinc-400 dark:placeholder-zinc-500"
          />
        </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Clients</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{clients.length}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Projects</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{clients.reduce((sum, c) => sum + (c._count?.tasks || 0), 0)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Revenue</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">₹{clients.reduce((sum, c) => sum + (c.totalRevenue || 0), 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Client Name</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Short Code</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Projects</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Invoices</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(c => (
              <tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{c.clientName}</td>
                <td className="px-4 py-3">
                  <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-mono font-medium text-zinc-700 dark:text-zinc-300">{c.clientShortCode}</span>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{c._count?.tasks || 0}</td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{c._count?.invoices || 0}</td>
                <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">₹{(c.totalRevenue || 0).toLocaleString()}</td>
              </tr>
            ))}
            {clients.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No clients assigned to you</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
