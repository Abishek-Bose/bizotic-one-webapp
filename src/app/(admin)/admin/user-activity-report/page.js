'use client'

import { useState, useEffect, useCallback } from 'react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import { SkeletonTable } from '@/components/Skeleton'
import StatsCard from '@/components/StatsCard'
import { Search, Users, ListTodo, CalendarCheck, Clock, Award } from 'lucide-react'

const EXPORT_COLUMNS = [
  { label: 'User', accessor: r => r.user?.name || r.name || '' },
  { label: 'Tasks Completed', accessor: r => r.tasksCompleted },
  { label: 'Attendance Days', accessor: r => r.attendanceDays },
  { label: 'Avg Time Logged (hrs)', accessor: r => r.avgTimeLogged },
  { label: 'On-Time Rate (%)', accessor: r => r.onTimeRate },
  { label: 'Productivity Score', accessor: r => r.productivityScore },
]

export default function UserActivityReportPage() {
  const [data, setData] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 10 })
      if (search) params.set('search', search)
      const res = await fetch(`/api/user-activity-report?${params}`)
      const json = await res.json()
      setData(json.users || json.data || [])
      setStats(json.stats || {})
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
      {/* Breadcrumb */}
      <div>
        <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
          Home &gt; Reports &gt; User Activity Report
        </p>
        <h1 className="text-xl font-bold mt-1" style={{ color: 'var(--foreground)' }}>
          User Activity Report
        </h1>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatsCard
          label="Total Users"
          value={stats.totalUsers ?? '—'}
          icon={Users}
          iconBg="#2F80ED"
        />
        <StatsCard
          label="Total Tasks Completed"
          value={stats.totalTasksCompleted ?? '—'}
          icon={ListTodo}
          iconBg="#1ABE17"
        />
        <StatsCard
          label="Total Attendance Days"
          value={stats.totalAttendanceDays ?? '—'}
          icon={CalendarCheck}
          iconBg="#FFA201"
        />
        <StatsCard
          label="Total Time Logged hrs"
          value={stats.totalTimeLogged ?? '—'}
          icon={Clock}
          iconBg="#E41F07"
        />
        <StatsCard
          label="Avg Productivity Score"
          value={stats.avgProductivityScore ?? '—'}
          icon={Award}
          iconBg="#3538CD"
        />
      </div>

      {/* Search + Export */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--gray-500)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </form>
        <ExportButton columns={EXPORT_COLUMNS} rows={data} filename="user-activity-report" title="User Activity Report" />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">User</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Tasks Completed</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Attendance Days</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Avg Time Logged (hrs)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">On-Time Rate (%)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Productivity Score</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonTable rows={10} cols={6} />
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No user activity data found
                  </td>
                </tr>
              ) : (
                data.map((row, idx) => (
                  <tr key={row.id || idx} className="table-row">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium text-white"
                          style={{ background: 'var(--primary)' }}
                        >
                          {(row.user?.name || row.name || '?').charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium" style={{ color: 'var(--foreground)' }}>
                          {row.user?.name || row.name || '—'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.tasksCompleted ?? '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.attendanceDays ?? '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.avgTimeLogged ?? '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.onTimeRate ?? '—'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--foreground)' }}>{row.productivityScore ?? '—'}</td>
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
