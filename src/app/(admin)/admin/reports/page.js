'use client'

import { useState, useEffect } from 'react'
import { FileText, Image, Calendar, ChevronDown, ChevronUp, User, Search } from 'lucide-react'
import { SkeletonCard } from '@/components/Skeleton'
import Pagination from '@/components/Pagination'

export default function AdminReportsPage() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [expandedReport, setExpandedReport] = useState(null)
  const [search, setSearch] = useState('')

  async function fetchReports() {
    const res = await fetch(`/api/reports?page=${page}&limit=15`)
    const data = await res.json()
    setReports(data.reports || [])
    setTotalPages(Math.ceil((data.total || 0) / (data.limit || 15)))
    setLoading(false)
  }

  useEffect(() => { fetchReports() }, [page])

  function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  }

  const filteredReports = search
    ? reports.filter(r =>
        r.title.toLowerCase().includes(search.toLowerCase()) ||
        r.user?.name?.toLowerCase().includes(search.toLowerCase())
      )
    : reports

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Team Reports</h1>
        <SkeletonCard count={3} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Team Reports</h1>
        <div className="relative w-full sm:w-auto">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search by title or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 pl-9 pr-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:focus:ring-zinc-400 w-full sm:w-64"
          />
        </div>
      </div>

      {filteredReports.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center">
          <FileText size={40} className="mx-auto mb-3 text-zinc-300 dark:text-zinc-600" />
          <p className="text-zinc-500 dark:text-zinc-400">
            {search ? 'No reports match your search.' : 'No reports submitted yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReports.map((report) => {
            const isExpanded = expandedReport === report.id
            return (
              <div key={report.id} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
                <button
                  onClick={() => setExpandedReport(isExpanded ? null : report.id)}
                  className="flex w-full items-center justify-between p-4 text-left cursor-pointer"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{report.title}</h3>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="flex items-center gap-1"><User size={12} />{report.user?.name}</span>
                      <span className="flex items-center gap-1"><Calendar size={12} />{formatDate(report.createdAt)}</span>
                      {report.screenshotUrl && <span className="flex items-center gap-1"><Image size={12} />Has screenshot</span>}
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp size={18} className="text-zinc-400" /> : <ChevronDown size={18} className="text-zinc-400" />}
                </button>

                {isExpanded && (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-medium">Submitted by:</span>
                      <span>{report.user?.name} ({report.user?.employeeId || report.user?.email})</span>
                    </div>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">{report.description}</p>
                    {report.screenshotUrl && (
                      <div>
                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">Screenshot:</p>
                        <img
                          src={report.screenshotUrl}
                          alt="Report screenshot"
                          className="max-w-full max-h-96 rounded-lg border border-zinc-200 dark:border-zinc-700"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {totalPages > 1 && (
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  )
}
