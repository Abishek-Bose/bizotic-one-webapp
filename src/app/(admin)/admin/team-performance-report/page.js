'use client'

import { useState, useEffect, useCallback } from 'react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import { Search } from 'lucide-react'

const EXPORT_COLUMNS = [
  { label: 'Team Name', accessor: r => r.teamName || r.name || '' },
  { label: 'Leader', accessor: r => r.leader?.name || r.leaderName || '' },
  { label: 'Members Count', accessor: r => r.membersCount },
  { label: 'Tasks Completed', accessor: r => r.tasksCompleted },
  { label: 'Avg Completion Time (days)', accessor: r => r.avgCompletionTime },
  { label: 'Performance Score', accessor: r => r.performanceScore },
]

export default function TeamPerformanceReportPage() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 10 })
      if (search) params.set('search', search)
      const res = await fetch(`/api/team-performance?${params}`)
      const json = await res.json()
      setData(json.teams || json.data || [])
      setTotalPages(json.totalPages || 1)
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  function handleSearch(e) {
    e.preventDefault()
    setPage(1)
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Header */}
      <div>
        <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
          Home &gt; Reports &gt; Team Performance Report
        </p>
        <h1 className="text-xl font-bold mt-1" style={{ color: 'var(--foreground)' }}>
          Team Performance Report
        </h1>
      </div>

      {/* Search + Export */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            type="text"
            placeholder="Search teams..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--gray-500)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </form>
        <ExportButton columns={EXPORT_COLUMNS} rows={data} filename="team-performance-report" title="Team Performance Report" />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Team Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Leader</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Members Count</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Tasks Completed</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Avg Completion Time (days)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Performance Score</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 6 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-24 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No team performance data found
                  </td>
                </tr>
              ) : (
                data.map((row, idx) => (
                  <tr key={row.id || idx} className="table-row">
                    <td className="px-4 py-3 whitespace-nowrap font-medium" style={{ color: 'var(--foreground)' }}>
                      {row.teamName || row.name || '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium text-white"
                          style={{ background: 'var(--primary)' }}
                        >
                          {(row.leader?.name || row.leaderName || '?').charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium" style={{ color: 'var(--foreground)' }}>
                          {row.leader?.name || row.leaderName || '—'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.membersCount ?? '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.tasksCompleted ?? '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.avgCompletionTime ?? '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.performanceScore ?? '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
