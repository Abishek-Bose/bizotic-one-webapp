'use client'

import { useState, useEffect, useCallback, useRef, useId } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  FileText, Image as ImageIcon, Send, Calendar, ChevronDown, ChevronUp,
  Clock, User, MessageSquare, Check, AlertTriangle, CheckCircle2, XCircle, Inbox, Mailbox, Globe,
} from 'lucide-react'
import { SkeletonCard } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import { isAdmin } from '@/lib/roles'
import DateInput from '@/components/DateInput'
const STATUS_META = {
  PENDING: { label: 'Pending', color: 'bg-amber-50 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300', Icon: Clock },
  REVIEWED: { label: 'Reviewed', color: 'bg-blue-50 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300', Icon: Check },
  APPROVED: { label: 'Approved', color: 'bg-green-50 text-green-700 dark:bg-green-900/50 dark:text-green-300', Icon: CheckCircle2 },
  CHANGES_REQUESTED: { label: 'Changes Requested', color: 'bg-rose-50 text-rose-600 dark:bg-rose-900/50 dark:text-rose-300', Icon: AlertTriangle },
}

function formatDateTime(dt) {
  if (!dt) return 'â€”'
  return new Date(dt).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata',
  })
}

const ROLE_LABEL = {
  admin: 'Admin',
  'sub-admin': 'Sub-Admin',
  bdm: 'BDM',
  team_leader: 'Team Leader',
  team_member: 'Team Member',
}

// Plain-English label for an audit entry's status transition. Keeps the
// activity log readable instead of "changed status assigned → approved".
function auditActionLabel(entry) {
  if (!entry.fromStatus) return 'submitted the report'
  switch (entry.toStatus) {
    case 'APPROVED': return 'approved the report'
    case 'CHANGES_REQUESTED': return 'requested changes'
    case 'REVIEWED': return 'marked the report reviewed'
    case 'PENDING': return 'reset the report to pending'
    default: return `changed status ${entry.fromStatus.replace('_', ' ').toLowerCase()} → ${entry.toStatus.replace('_', ' ').toLowerCase()}`
  }
}

function formatDate(dt) {
  if (!dt) return 'â€”'
  return new Date(dt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

function formatMinutes(mins) {
  if (!mins && mins !== 0) return 'â€”'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.PENDING
  const { Icon } = meta
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.color}`}>
      <Icon size={12} />
      {meta.label}
    </span>
  )
}

function UserChip({ user }) {
  if (!user) return <span className="text-xs text-[var(--gray-500)]">â€”</span>
  const initials = (user.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      {user.profilePicture ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.profilePicture} alt={user.name} width={20} height={20} className="rounded-full object-cover" />
      ) : (
        <span className="inline-flex size-5 items-center justify-center rounded-full bg-[var(--background)] text-[10px] font-semibold text-[var(--foreground)]">
          {initials}
        </span>
      )}
      <span className="font-medium text-[var(--foreground)]">{user.name}</span>
      {user.role && <span className="text-[var(--gray-500)]">Â· {user.role.replace('_', ' ')}</span>}
    </span>
  )
}

export default function DailyReportWorkspace({ currentUserRole }) {
  const role = currentUserRole
  const canSubmit = ['team_member', 'team_leader', 'bdm'].includes(role)
  const canReceive = ['team_leader', 'bdm', 'admin', 'sub-admin'].includes(role)
  const canSeeAll = ['admin', 'sub-admin', 'bdm'].includes(role)

  const sp = useSearchParams()
  const initialBox = sp?.get('box')
  const initialId = sp?.get('id')

  // Default tab: notification ?box= wins, then role default.
  //
  // Admin / sub-admin start on "All Reports" because reports are rarely
  // submitted to them as a recipient — members submit to their team leader,
  // leaders submit to BDMs. Defaulting them to Inbox showed an empty list
  // and made it look like there were no reports at all.
  // Other receiving roles (BDM, team_leader) keep Inbox as default since
  // they're the actual recipients in the team chain.
  const defaultTab =
    initialBox === 'inbox' || initialBox === 'sent' || initialBox === 'all'
      ? initialBox
      : (role === 'admin' || role === 'sub-admin') && canSeeAll
        ? 'all'
        : canReceive
          ? 'inbox'
          : 'sent'
  const [tab, setTab] = useState(defaultTab)
  const fieldId = useId()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [expanded, setExpanded] = useState(null)
  const [comments, setComments] = useState({}) // { [reportId]: [...] }
  const [commentDraft, setCommentDraft] = useState({}) // { [reportId]: 'text' }
  const [me, setMe] = useState(null)
  const toast = useToast()
  const deepLinkHandledRef = useRef(false)

  // Submit form
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [hours, setHours] = useState('')
  const [minutes, setMinutes] = useState('')
  const [screenshot, setScreenshot] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(d => setMe(d.user)).catch(() => {})
  }, [])

  const fetchReports = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '10' })
    if (tab === 'inbox') params.set('box', 'inbox')
    else if (tab === 'sent') params.set('box', 'sent')
    // tab === 'all' â†’ no box param, uses role default
    try {
      const res = await fetch(`/api/reports?${params}`)
      const data = await res.json()
      setReports(data.reports || [])
      setTotalPages(data.totalPages || 1)
    } catch {
      toast.error('Failed to load reports')
    }
    setLoading(false)
  }, [page, tab, toast])

  useEffect(() => { fetchReports() }, [fetchReports])
  useEffect(() => { setPage(1) }, [tab])

  // Deep-link: open ?id=<reportId> directly. Fetches the single report,
  // prepends to the visible list, auto-expands, and scrolls into view.
  // Waits for initial list fetch (loading→false) so fetchReports can't
  // overwrite the prepended row.
  useEffect(() => {
    if (!initialId || deepLinkHandledRef.current || loading) return
    deepLinkHandledRef.current = true
    let cancelled = false
    let scrollTimer
    ;(async () => {
      try {
        const res = await fetch(`/api/reports/${initialId}`)
        if (!res.ok) return
        const data = await res.json()
        if (cancelled || !data?.report) return
        setReports(prev => {
          const exists = prev.some(r => r.id === data.report.id)
          return exists ? prev : [data.report, ...prev]
        })
        setExpanded(data.report.id)
        if (data.report.comments) {
          setComments(c => ({ ...c, [data.report.id]: data.report.comments }))
        }
        // Scroll after the row mounts
        scrollTimer = setTimeout(() => {
          const el = document.getElementById(`report-${data.report.id}`)
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 100)
      } catch { /* ignore */ }
    })()
    return () => {
      cancelled = true
      if (scrollTimer) clearTimeout(scrollTimer)
    }
  }, [initialId, loading])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim() || !description.trim()) {
      toast.error('Title and description are required')
      return
    }
    const totalMinutes = (parseInt(hours || '0', 10) * 60) + parseInt(minutes || '0', 10)

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('description', description.trim())
      formData.append('reportDate', reportDate)
      if (totalMinutes > 0) formData.append('minutesSpent', String(totalMinutes))
      if (screenshot) formData.append('screenshot', screenshot)

      const res = await fetch('/api/reports', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to submit')
        return
      }
      toast.success('Report submitted')
      setTitle(''); setDescription(''); setHours(''); setMinutes(''); setScreenshot(null)
      setReportDate(new Date().toISOString().slice(0, 10))
      setShowForm(false)
      setTab('sent')
      setPage(1)
      fetchReports()
    } catch {
      toast.error('Failed to submit')
    }
    setSubmitting(false)
  }

  async function toggleExpand(reportId) {
    if (expanded === reportId) { setExpanded(null); return }
    setExpanded(reportId)
    if (!comments[reportId]) {
      try {
        const res = await fetch(`/api/reports/${reportId}/comments`)
        const data = await res.json()
        setComments(c => ({ ...c, [reportId]: data.comments || [] }))
      } catch { /* ignore */ }
    }
  }

  async function addComment(reportId) {
    const body = (commentDraft[reportId] || '').trim()
    if (!body) return
    try {
      const res = await fetch(`/api/reports/${reportId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      setComments(c => ({ ...c, [reportId]: [...(c[reportId] || []), data.comment] }))
      setCommentDraft(d => ({ ...d, [reportId]: '' }))
      // Refresh comment count on list
      setReports(rs => rs.map(r => r.id === reportId ? { ...r, _count: { ...r._count, comments: (r._count?.comments || 0) + 1 } } : r))
    } catch {
      toast.error('Failed to post comment')
    }
  }

  async function updateStatus(reportId, status) {
    try {
      const res = await fetch(`/api/reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      toast.success(`Marked as ${STATUS_META[status].label}`)
      setReports(rs => rs.map(r => r.id === reportId ? { ...r, ...data.report } : r))
    } catch {
      toast.error('Failed to update')
    }
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Daily Reports</h1>
          <p className="text-xs text-[var(--gray-500)] mt-1">Hierarchical reporting chain with comments and reviews.</p>
        </div>
        {canSubmit && (
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 btn btn-primary">
            <Send size={16} />
            {showForm ? 'Cancel' : 'New Report'}
          </button>
        )}
      </div>

      {/* Submit Form */}
      {showForm && canSubmit && (
        <form onSubmit={handleSubmit} className="card p-5 space-y-4">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Submit Daily Report</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${fieldId}-title`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Title</label>
              <input id={`${fieldId}-title`}
                type="text" value={title} onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Completed onboarding screen"
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-reportDate`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Report Date</label>
              <DateInput id={`${fieldId}-reportDate`}
                value={reportDate} onChange={e => setReportDate(e.target.value)}
                max={new Date().toISOString().slice(0, 10)}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${fieldId}-description`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Description</label>
            <textarea id={`${fieldId}-description`}
              rows={4} value={description} onChange={e => setDescription(e.target.value)}
              placeholder="What you worked on, progress, blockers..."
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Time Spent</label>
              <div className="flex items-center gap-2">
                <input
                  type="number" min="0" value={hours} onChange={e => setHours(e.target.value)}
                  placeholder="0"
                  className="w-20 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <span className="text-sm text-[var(--gray-500)]">hours</span>
                <input
                  type="number" min="0" max="59" value={minutes} onChange={e => setMinutes(e.target.value)}
                  placeholder="0"
                  className="w-20 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <span className="text-sm text-[var(--gray-500)]">min</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">
                Screenshot <span className="text-[var(--gray-500)]">(optional)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--gray-500)] hover:bg-[var(--background)]">
                <ImageIcon size={16} />
                <span className="truncate">{screenshot ? screenshot.name : 'Choose file'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={e => setScreenshot(e.target.files[0] || null)} />
              </label>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="flex items-center gap-2 btn btn-primary disabled:opacity-50">
            <Send size={16} />
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--card-border)]">
        {canReceive && (
          <TabButton active={tab === 'inbox'} onClick={() => setTab('inbox')} Icon={Inbox} label="Inbox" />
        )}
        {canSubmit && (
          <TabButton active={tab === 'sent'} onClick={() => setTab('sent')} Icon={Mailbox} label="My Reports" />
        )}
        {canSeeAll && (
          <TabButton active={tab === 'all'} onClick={() => setTab('all')} Icon={Globe} label="All Reports" />
        )}
      </div>

      {/* Reports List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : reports.length === 0 ? (
        <div className="card p-10 text-center">
          <FileText size={40} className="mx-auto mb-3 text-[var(--gray-300)]" />
          <p className="text-[var(--gray-500)]">
            {tab === 'inbox' ? 'No reports assigned to you for review.' : tab === 'sent' ? 'You haven\'t submitted any reports yet.' : 'No reports found.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map(r => {
            const isOpen = expanded === r.id
            const canReview = me && (isAdmin(me) || r.recipientId === me.id)
            const thread = comments[r.id] || []
            return (
              <div key={r.id} id={`report-${r.id}`} className="card overflow-hidden">
                {/* Card Header */}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <button onClick={() => toggleExpand(r.id)} className="flex-1 min-w-0 text-left">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <h3 className="font-medium text-[var(--foreground)] truncate">{r.title}</h3>
                        <StatusBadge status={r.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--gray-500)]">
                        <span className="flex items-center gap-1"><User size={12} /> From: <UserChip user={r.user} /></span>
                        <span className="flex items-center gap-1"><Send size={12} /> To: <UserChip user={r.recipient} /></span>
                        <span className="flex items-center gap-1"><Calendar size={12} /> Report for: {formatDate(r.reportDate)}</span>
                        <span className="flex items-center gap-1"><Clock size={12} /> Submitted: {formatDateTime(r.createdAt)}</span>
                        {r.minutesSpent != null && (
                          <span className="flex items-center gap-1"><Clock size={12} /> Time: {formatMinutes(r.minutesSpent)}</span>
                        )}
                        {r._count?.comments > 0 && (
                          <span className="flex items-center gap-1"><MessageSquare size={12} /> {r._count.comments}</span>
                        )}
                      </div>
                    </button>
                    <button onClick={() => toggleExpand(r.id)} className="p-1 text-[var(--gray-500)] shrink-0">
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>
                </div>

                {/* Expanded */}
                {isOpen && (
                  <div className="border-t border-[var(--card-border)] p-4 space-y-4">
                    <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">{r.description}</p>

                    {r.screenshotUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.screenshotUrl} alt="" className="max-w-full max-h-96 rounded-lg border border-[var(--card-border)]" />
                    )}

                    {r.reviewedAt && (
                      <p className="text-xs text-[var(--gray-500)]">
                        {r.reviewedBy?.name
                          ? <>Last reviewed by <span className="font-medium text-[var(--foreground)]">{r.reviewedBy.name}</span> on {formatDateTime(r.reviewedAt)}</>
                          : <>Last reviewed on {formatDateTime(r.reviewedAt)}</>}
                      </p>
                    )}

                    {/* Audit timeline — visible to full admin and report
                        submitter; everyone else sees only their own actions
                        (server scrubs the rest). Admin uses this to see
                        which sub-admin approved / requested changes. */}
                    {r.auditEntries && r.auditEntries.length > 0 && (
                      <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--gray-500)] mb-2">Activity</p>
                        <ul className="space-y-1.5">
                          {r.auditEntries.map(a => (
                            <li key={a.id} className="text-xs text-[var(--foreground)] flex items-start gap-2">
                              <Clock size={11} className="mt-0.5 text-[var(--gray-500)] flex-shrink-0" />
                              <span className="flex-1">
                                <span className="font-medium">{a.actor?.name || '—'}</span>
                                {a.actor?.role && <span className="text-[var(--gray-500)]"> · {ROLE_LABEL[a.actor.role] || a.actor.role}</span>}
                                <span className="text-[var(--gray-500)]">
                                  {' '}{auditActionLabel(a)}
                                </span>
                                <span className="text-[var(--gray-500)]"> · {formatDateTime(a.createdAt)}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Review actions */}
                    {canReview && (
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => updateStatus(r.id, 'REVIEWED')} className="btn btn-sm" style={{ background: 'var(--info-light)', color: 'var(--info)' }}>
                          <Check size={14} /> Mark Reviewed
                        </button>
                        <button onClick={() => updateStatus(r.id, 'APPROVED')} className="btn btn-sm" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>
                          <CheckCircle2 size={14} /> Approve
                        </button>
                        <button onClick={() => updateStatus(r.id, 'CHANGES_REQUESTED')} className="btn btn-sm" style={{ background: 'var(--danger-light)', color: 'var(--danger)' }}>
                          <XCircle size={14} /> Request Changes
                        </button>
                      </div>
                    )}

                    {/* Comments */}
                    <div className="space-y-3 pt-2 border-t border-[var(--card-border)]">
                      <p className="text-xs font-semibold text-[var(--gray-500)] uppercase tracking-wide">Comments</p>
                      {thread.length === 0 ? (
                        <p className="text-xs text-[var(--gray-500)]">No comments yet.</p>
                      ) : (
                        <ul className="space-y-2">
                          {thread.map(c => (
                            <li key={c.id} className="flex gap-2 items-start">
                              <div className="flex-1 rounded-lg bg-[var(--background)] px-3 py-2">
                                <div className="flex items-center gap-2 mb-1">
                                  <UserChip user={c.user} />
                                  <span className="text-[10px] text-[var(--gray-500)]">{formatDateTime(c.createdAt)}</span>
                                </div>
                                <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">{c.body}</p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Add Comment */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={commentDraft[r.id] || ''}
                          onChange={e => setCommentDraft(d => ({ ...d, [r.id]: e.target.value }))}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addComment(r.id) } }}
                          placeholder="Write a comment..."
                          className="flex-1 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                        />
                        <button onClick={() => addComment(r.id)} className="btn btn-primary btn-sm">
                          <Send size={14} /> Send
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
    </div>
  )
}

function TabButton({ active, onClick, Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
        active
          ? 'border-[var(--primary)] text-[var(--primary)]'
          : 'border-transparent text-[var(--gray-500)] hover:text-[var(--foreground)]'
      }`}
    >
      <Icon size={14} />
      {label}
    </button>
  )
}
