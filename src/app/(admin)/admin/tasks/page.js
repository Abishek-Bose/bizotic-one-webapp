'use client'

import { useState, useEffect } from 'react'
import { Search } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const EXPORT_COLUMNS = [
  { label: 'Client', accessor: t => t.client?.clientName || '' },
  { label: 'Code', accessor: t => t.client?.clientShortCode || '' },
  { label: 'Category', accessor: t => t.category },
  { label: 'Description', accessor: t => t.description },
  { label: 'Assigned By', accessor: t => t.assignedBy?.name || '' },
  { label: 'Team Leader', accessor: t => t.teamLeader?.name || '' },
  { label: 'Deadline', accessor: t => new Date(t.deadline).toLocaleDateString() },
  { label: 'Status', accessor: t => t.status },
  { label: 'Files', accessor: t => t._count?.files || 0 },
]

const STATUS_COLORS = {
  ASSIGNED: 'bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  PROCESSING: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  COMPLETED: 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300',
  ON_HOLD: 'bg-orange-50 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  REVISION: 'bg-red-50 text-red-600 dark:bg-red-900 dark:text-red-300',
}

export default function AdminTasksPage() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  async function fetchTasks() {
    const params = new URLSearchParams()
    if (filter) params.set('status', filter)
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('limit', '10')
    const res = await fetch(`/api/tasks?${params}`)
    const data = await res.json()
    setTasks(data.tasks || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  useEffect(() => { fetchTasks() }, [filter, search, page])
  useEffect(() => { setPage(1) }, [filter, search])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-28 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="flex gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-7 w-20 rounded-lg bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
          ))}
        </div>
        <SkeletonTable rows={6} cols={8} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">All Tasks</h1>
        <div className="flex flex-wrap items-center gap-3">
        <ExportButton columns={EXPORT_COLUMNS} rows={tasks} filename="tasks" title="Tasks Report" />
        <div className="relative w-full sm:w-auto">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
          <input
            placeholder="Search client or category..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 w-full sm:w-64"
          />
        </div>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {['', 'ASSIGNED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'REVISION'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === s ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 min-w-0">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Client</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Category</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Description</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Assigned By</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Team Leader</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Deadline</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Status</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Files</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(t => {
              const isOverdue = new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
              return (
                <tr key={t.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                  <td className="px-4 py-3">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">{t.client?.clientName}</span>
                    <span className="ml-1.5 rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-xs font-mono text-zinc-500 dark:text-zinc-400">{t.client?.clientShortCode}</span>
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{t.category}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 max-w-[200px] truncate">{t.description}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{t.assignedBy?.name}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{t.teamLeader?.name}</td>
                  <td className={`px-4 py-3 ${isOverdue ? 'font-medium text-red-600 dark:text-red-400' : 'text-zinc-600 dark:text-zinc-400'}`}>
                    {new Date(t.deadline).toLocaleDateString()}
                    {isOverdue && <span className="ml-1 text-xs">(overdue)</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[t.status] || 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">{t._count?.files || 0}</td>
                </tr>
              )
            })}
            {tasks.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No tasks found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
