'use client'

import { useState, useEffect, useCallback } from 'react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import { SkeletonTable } from '@/components/Skeleton'
import { Search } from 'lucide-react'

function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  }) + ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

function calcDuration(loginAt, logoutAt) {
  if (!loginAt || !logoutAt) return '—'
  const diff = new Date(logoutAt) - new Date(loginAt)
  if (diff < 0) return '—'
  const hours = Math.floor(diff / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)
  return `${hours}h ${minutes}m`
}

function parseDevice(userAgent) {
  if (!userAgent) return '—'
  let browser = 'Unknown'
  let os = 'Unknown'

  if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) browser = 'Chrome'
  else if (userAgent.includes('Firefox')) browser = 'Firefox'
  else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) browser = 'Safari'
  else if (userAgent.includes('Edg')) browser = 'Edge'
  else if (userAgent.includes('Opera') || userAgent.includes('OPR')) browser = 'Opera'

  if (userAgent.includes('Windows')) os = 'Windows'
  else if (userAgent.includes('Mac')) os = 'macOS'
  else if (userAgent.includes('Linux')) os = 'Linux'
  else if (userAgent.includes('Android')) os = 'Android'
  else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) os = 'iOS'

  return `${browser}/${os}`
}

const EXPORT_COLUMNS = [
  { label: 'User', accessor: r => r.user?.name || r.name || '' },
  { label: 'Login Time', accessor: r => formatDateTime(r.loginAt) },
  { label: 'Logout Time', accessor: r => formatDateTime(r.logoutAt) },
  { label: 'Session Duration', accessor: r => calcDuration(r.loginAt, r.logoutAt) },
  { label: 'IP Address', accessor: r => r.ipAddress || '' },
  { label: 'Device', accessor: r => parseDevice(r.userAgent || r.device) },
  { label: 'Status', accessor: r => r.status || '' },
]

export default function UserLoginReportPage() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 10 })
      if (search) params.set('search', search)
      const res = await fetch(`/api/login-history?${params}`)
      const json = await res.json()
      setData(json.logs || json.data || [])
      setTotalPages(json.totalPages || 1)
      setTotal(json.total || 0)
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
            Home &gt; Reports &gt; Login History
          </p>
          <div className="flex items-center gap-2 mt-1">
            <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>
              Login History
            </h1>
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{ background: 'var(--success)', color: '#fff' }}
            >
              {total}
            </span>
          </div>
        </div>
        <ExportButton columns={EXPORT_COLUMNS} rows={data} filename="login-history" title="Login History Report" />
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
        <input
          type="text"
          placeholder="Search by user name..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--gray-500)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />
      </form>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">User</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Login Time</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Logout Time</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Session Duration</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">IP Address</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Device</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonTable rows={10} cols={7} />
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No login records found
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
                    <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--foreground)' }}>
                      {formatDateTime(row.loginAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--foreground)' }}>
                      {formatDateTime(row.logoutAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--foreground)' }}>
                      {calcDuration(row.loginAt, row.logoutAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--foreground)' }}>
                      {row.ipAddress || '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--foreground)' }}>
                      {parseDevice(row.userAgent || row.device)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.status === 'Success' || row.status === 'success' ? (
                        <span
                          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                          style={{ background: 'rgba(26,190,23,0.1)', color: '#1ABE17' }}
                        >
                          Success
                        </span>
                      ) : row.status === 'Failed' || row.status === 'failed' ? (
                        <span
                          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                          style={{ background: 'rgba(228,31,7,0.1)', color: '#E41F07' }}
                        >
                          Failed
                        </span>
                      ) : (
                        <span style={{ color: 'var(--gray-500)' }}>{row.status || '—'}</span>
                      )}
                    </td>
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
