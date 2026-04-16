'use client'

import { useState, useEffect, useCallback } from 'react'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import { SkeletonTable } from '@/components/Skeleton'
import { Search } from 'lucide-react'

const RESULT_BADGE = {
  ALLOWED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  DENIED_LOCATION: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  BAD_PASSWORD: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  INACTIVE: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

const RESULT_LABEL = {
  ALLOWED: 'Allowed',
  DENIED_LOCATION: 'Denied (Location)',
  BAD_PASSWORD: 'Bad Password',
  INACTIVE: 'Inactive',
}

const RESULTS = ['', 'ALLOWED', 'DENIED_LOCATION', 'BAD_PASSWORD', 'INACTIVE']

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
  const [tab, setTab] = useState('sessions') // 'sessions' | 'audit'
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [resultFilter, setResultFilter] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      if (tab === 'sessions') {
        const params = new URLSearchParams({ page, limit: 10 })
        if (search) params.set('search', search)
        const res = await fetch(`/api/login-history?${params}`)
        const json = await res.json()
        setData(json.loginHistory || json.logs || json.data || [])
        setTotalPages(json.totalPages || 1)
        setTotal(json.total || 0)
      } else {
        const params = new URLSearchParams({ page, limit: 25 })
        if (search) params.set('search', search)
        if (resultFilter) params.set('result', resultFilter)
        const res = await fetch(`/api/login-attempts?${params}`)
        const json = await res.json()
        setData(json.attempts || [])
        setTotalPages(json.totalPages || 1)
        setTotal(json.total || 0)
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [tab, page, search, resultFilter])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    setPage(1)
  }, [tab, resultFilter])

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
        {tab === 'sessions' && (
          <ExportButton columns={EXPORT_COLUMNS} rows={data} filename="login-history" title="Login History Report" />
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--card-border)]">
        <button
          onClick={() => setTab('sessions')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'sessions'
              ? 'border-[var(--primary)] text-[var(--primary)]'
              : 'border-transparent text-[var(--gray-500)] hover:text-[var(--foreground)]'
          }`}
        >
          Sessions
        </button>
        <button
          onClick={() => setTab('audit')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'audit'
              ? 'border-[var(--primary)] text-[var(--primary)]'
              : 'border-transparent text-[var(--gray-500)] hover:text-[var(--foreground)]'
          }`}
        >
          Gate Audit
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearch} className="relative flex-1 min-w-[200px] max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            type="text"
            placeholder={tab === 'sessions' ? 'Search by user name...' : 'Search by name, email or IP...'}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--gray-500)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </form>
        {tab === 'audit' && (
          <select
            value={resultFilter}
            onChange={e => setResultFilter(e.target.value)}
            className="form-input"
          >
            {RESULTS.map(r => <option key={r} value={r}>{r ? RESULT_LABEL[r] : 'All Results'}</option>)}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'sessions' ? (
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
          ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">When</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">User</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Email</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">IP</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Coords</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Result</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Reason</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonTable rows={10} cols={7} />
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No login attempts recorded yet.
                  </td>
                </tr>
              ) : (
                data.map(row => (
                  <tr key={row.id} className="table-row">
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--foreground)]">{formatDateTime(row.createdAt)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.user ? (
                        <>
                          <div className="font-medium text-[var(--foreground)]">{row.user.name}</div>
                          <div className="text-xs text-[var(--gray-500)]">{row.user.employeeId || row.user.role}</div>
                        </>
                      ) : (
                        <span className="text-[var(--gray-500)]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--gray-500)]">{row.email || '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--gray-500)] font-mono text-xs">{row.ipAddress || '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--gray-500)] font-mono text-xs">
                      {row.lat != null && row.lng != null ? (
                        <a
                          href={`https://www.google.com/maps?q=${row.lat},${row.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--primary)] hover:underline"
                        >
                          {row.lat.toFixed(4)}, {row.lng.toFixed(4)}
                        </a>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${RESULT_BADGE[row.result] || ''}`}>
                        {RESULT_LABEL[row.result] || row.result}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--gray-500)] max-w-[320px] truncate" title={row.reason || ''}>
                      {row.reason || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          )}
        </div>
      </div>

      {/* Pagination */}
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
