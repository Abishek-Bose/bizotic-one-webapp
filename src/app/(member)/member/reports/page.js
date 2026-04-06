'use client'

import { useState, useEffect } from 'react'
import { FileText, Image, Send, Calendar, ChevronDown, ChevronUp } from 'lucide-react'
import { SkeletonCard } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'

export default function MemberReportsPage() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [expandedReport, setExpandedReport] = useState(null)
  const toast = useToast()

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [screenshot, setScreenshot] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)

  async function fetchReports() {
    const res = await fetch(`/api/reports?page=${page}&limit=10`)
    const data = await res.json()
    setReports(data.reports || [])
    setTotalPages(Math.ceil((data.total || 0) / (data.limit || 10)))
    setLoading(false)
  }

  useEffect(() => { fetchReports() }, [page])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim() || !description.trim()) {
      toast.error('Title and description are required')
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('description', description.trim())
      if (screenshot) {
        formData.append('screenshot', screenshot)
      }

      const res = await fetch('/api/reports', { method: 'POST', body: formData })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to submit report')
        return
      }

      toast.success('Report submitted successfully')
      setTitle('')
      setDescription('')
      setScreenshot(null)
      setShowForm(false)
      setPage(1)
      fetchReports()
    } catch {
      toast.error('Failed to submit report')
    } finally {
      setSubmitting(false)
    }
  }

  function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="space-y-4 p-4 md:p-6">
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Daily Reports</h1>
        <SkeletonCard count={3} />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Daily Reports</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 btn btn-primary"
        >
          <Send size={16} />
          {showForm ? 'Cancel' : 'New Report'}
        </button>
      </div>

      {/* Submit Report Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card p-5 space-y-4">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Submit Daily Report</h2>

          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Completed landing page design"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:focus:ring-zinc-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you worked on today, progress made, any blockers..."
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:focus:ring-zinc-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
              Screenshot <span className="text-[var(--gray-500)]">(optional)</span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--gray-500)] hover:bg-[var(--background)] dark:hover:bg-[var(--primary-light)]">
                <Image size={16} />
                {screenshot ? screenshot.name : 'Choose file'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setScreenshot(e.target.files[0] || null)}
                />
              </label>
              {screenshot && (
                <button type="button" onClick={() => setScreenshot(null)} className="text-xs text-red-500 hover:text-red-700">
                  Remove
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 btn btn-primary disabled:opacity-50"
          >
            <Send size={16} />
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      )}

      {/* Reports List */}
      {reports.length === 0 ? (
        <div className="card p-10 text-center">
          <FileText size={40} className="mx-auto mb-3 text-[var(--gray-300)]" />
          <p className="text-[var(--gray-500)]">No reports yet. Submit your first daily report!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => {
            const isExpanded = expandedReport === report.id
            return (
              <div key={report.id} className="card overflow-hidden">
                <button
                  onClick={() => setExpandedReport(isExpanded ? null : report.id)}
                  className="flex w-full items-center justify-between p-4 text-left"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-[var(--foreground)] truncate">{report.title}</h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-[var(--gray-500)]">
                      <span className="flex items-center gap-1"><Calendar size={12} />{formatDate(report.createdAt)}</span>
                      {report.screenshotUrl && <span className="flex items-center gap-1"><Image size={12} />Has screenshot</span>}
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp size={18} className="text-[var(--gray-500)]" /> : <ChevronDown size={18} className="text-[var(--gray-500)]" />}
                </button>

                {isExpanded && (
                  <div className="border-t border-[var(--card-border)] p-4 space-y-3">
                    <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">{report.description}</p>
                    {report.screenshotUrl && (
                      <div>
                        <p className="text-xs font-medium text-[var(--gray-500)] mb-2">Screenshot:</p>
                        <img
                          src={report.screenshotUrl}
                          alt="Report screenshot"
                          className="max-w-full max-h-96 rounded-lg border border-[var(--card-border)]"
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
