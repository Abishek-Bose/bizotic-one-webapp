'use client'

import { useState, useEffect, Suspense, useId } from 'react'
import { useSearchParams } from 'next/navigation'
import { Upload, Download, ChevronDown, ChevronUp, Search, Plus, ListTodo, Clock as ClockIcon, CheckCircle2 as CheckCircle2Icon, AlertTriangle as AlertTriangleIcon, Paperclip, X } from 'lucide-react'
import { uploadTaskFiles, prettyFileSize } from '@/lib/uploadTaskFiles'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import ActivityLog from '@/components/ActivityLog'
import Alert from '@/components/Alert'
import EmptyState from '@/components/EmptyState'
import StatsCard from '@/components/StatsCard'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import { useUser } from '@/components/UserContext'
import Pagination from '@/components/Pagination'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'
import CategoryServiceSelect from '@/components/tasks/CategoryServiceSelect'
import GstCategoryView, { isGstCategory } from '@/components/gst-category-router'

const STATUS_COLORS = {
  ASSIGNED: 'badge-info',
  PROCESSING: 'badge-warning',
  COMPLETED: 'badge-success',
  ON_HOLD: 'badge-secondary',
  REVISION: 'badge-danger',
}

const ALLOWED_TRANSITIONS = {
  ASSIGNED: ['PROCESSING'],
  PROCESSING: ['COMPLETED', 'ON_HOLD', 'REVISION'],
  ON_HOLD: ['PROCESSING'],
  REVISION: ['PROCESSING'],
  COMPLETED: [],
}

function LeaderTasksPageInner() {
  const searchParams = useSearchParams()
  const categoryParam = searchParams.get('category') || ''

  if (isGstCategory(categoryParam)) {
    return <GstCategoryView category={categoryParam} />
  }
  return <LeaderTasksPageBody categoryParam={categoryParam} />
}

function LeaderTasksPageBody({ categoryParam }) {
  const [tasks, setTasks] = useState([])
  const fieldId = useId()
  const [clients, setClients] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [expandedTask, setExpandedTask] = useState(null)
  const [updating, setUpdating] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ clientId: '', category: '', service: '', billingFrequency: '', description: '', deadline: '', teamLeaderId: '', assignedAt: '' })
  const [attachments, setAttachments] = useState([])
  const [formError, setFormError] = useState('')
  const toast = useToast()
  const { user: currentUser } = useUser()

  // File upload state
  const [uploadTaskId, setUploadTaskId] = useState(null)
  const [uploadFile, setUploadFile] = useState(null)
  const [uploading, setUploading] = useState(false)

  // Files list
  const [taskFiles, setTaskFiles] = useState({})

  async function fetchTasks() {
    const params = new URLSearchParams()
    if (filter) params.set('status', filter)
    if (search) params.set('search', search)
    if (categoryParam) params.set('category', categoryParam)
    params.set('page', String(page))
    params.set('limit', '10')
    const [tasksRes, clientsRes, usersRes] = await Promise.all([
      fetch(`/api/tasks?${params}`),
      fetch('/api/clients?limit=200&picker=true'),
      fetch('/api/users?limit=200&excludeAdmin=true'),
    ])
    const [tasksData, clientsData, usersData] = await Promise.all([
      tasksRes.json(),
      clientsRes.json(),
      usersRes.json(),
    ])
    setTasks(tasksData.tasks || [])
    setTotalPages(tasksData.totalPages || 1)
    setClients(clientsData.clients || [])
    setUsers(usersData.users || [])
    setLoading(false)
  }

  useEffect(() => { fetchTasks() }, [filter, search, page, categoryParam])
  useEffect(() => { setPage(1) }, [filter, search, categoryParam])

  async function handleCreateTask(e) {
    e.preventDefault()
    setFormError('')
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) { setFormError(data.error || 'Failed to create'); return }

    const newTaskId = data.task?.id
    if (newTaskId && attachments.length > 0) {
      const { ok, failed } = await uploadTaskFiles(newTaskId, attachments)
      if (failed.length > 0) {
        toast.error(`Task created. ${ok} file(s) uploaded, ${failed.length} failed: ${failed.map(f => f.name).join(', ')}`)
      } else {
        toast.success(`Task created with ${ok} attachment${ok === 1 ? '' : 's'}`)
      }
    } else {
      toast.success('Task created')
    }
    setForm({ clientId: '', category: '', service: '', billingFrequency: '', description: '', deadline: '', teamLeaderId: '', assignedAt: '' })
    setAttachments([])
    setShowForm(false)
    fetchTasks()
  }

  async function handleStatusChange(taskId, newStatus) {
    setUpdating(taskId)
    const res = await fetch(`/api/tasks/${taskId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || 'Failed to update status')
    } else {
      toast.success(`Task status updated to ${newStatus}`)
    }
    setUpdating(null)
    fetchTasks()
  }

  async function handleFileUpload(taskId) {
    if (!uploadFile) return
    setUploading(true)

    const formData = new FormData()
    formData.append('file', uploadFile)
    formData.append('taskId', taskId)

    const res = await fetch('/api/files/upload', { method: 'POST', body: formData })
    if (res.ok) {
      toast.success('File uploaded')
      setUploadTaskId(null)
      setUploadFile(null)
      fetchFiles(taskId)
      fetchTasks()
    } else {
      const data = await res.json()
      toast.error(data.error || 'Upload failed')
    }
    setUploading(false)
  }

  async function fetchFiles(taskId) {
    const res = await fetch(`/api/files/${taskId}`)
    const data = await res.json()
    setTaskFiles(prev => ({ ...prev, [taskId]: data.files || [] }))
  }

  function toggleExpand(taskId) {
    if (expandedTask === taskId) {
      setExpandedTask(null)
    } else {
      setExpandedTask(taskId)
      if (!taskFiles[taskId]) fetchFiles(taskId)
    }
  }

  // Stats
  const assigned = tasks.filter(t => t.status === 'ASSIGNED').length
  const processing = tasks.filter(t => t.status === 'PROCESSING').length
  const completed = tasks.filter(t => t.status === 'COMPLETED').length
  const overdue = tasks.filter(t => new Date(t.deadline) < new Date() && t.status !== 'COMPLETED').length

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-28 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonTable rows={4} cols={5} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'CRM', 'Tasks']} title={categoryParam ? `${categoryParam} Tasks` : 'My Tasks'}>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 btn btn-primary">
          <Plus size={16} /> Create Task
        </button>
      </PageHeader>

      {showForm && (
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-bold text-foreground">Create Task for Team</h3>
          {formError && <Alert variant="danger">{formError}</Alert>}
          <form onSubmit={handleCreateTask} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${fieldId}-clientId`} className="mb-1 block text-xs font-medium text-(--gray-500)">Client *</label>
              <select id={`${fieldId}-clientId`} required value={form.clientId} onChange={e => setForm({ ...form, clientId: e.target.value })} className="form-input w-full">
                <option value="">Select client</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>)}
              </select>
            </div>
            <CategoryServiceSelect
              labels
              category={form.category}
              service={form.service}
              billingFrequency={form.billingFrequency}
              onCategoryChange={val => setForm(f => ({ ...f, category: val }))}
              onServiceChange={val => setForm(f => ({ ...f, service: val }))}
              onBillingFrequencyChange={val => setForm(f => ({ ...f, billingFrequency: val }))}
              lockedCategory={categoryParam}
              className="form-input w-full"
            />
            <div className="sm:col-span-2">
              <label htmlFor={`${fieldId}-description`} className="mb-1 block text-xs font-medium text-(--gray-500)">Description *</label>
              <textarea id={`${fieldId}-description`} required rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="form-input w-full" />
            </div>
            <div>
              <label htmlFor={`${fieldId}-deadline`} className="mb-1 block text-xs font-medium text-(--gray-500)">Deadline *</label>
              <DateInput id={`${fieldId}-deadline`} required value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} className="form-input w-full" />
            </div>
            <div>
              <label htmlFor={`${fieldId}-teamLeaderId`} className="mb-1 block text-xs font-medium text-(--gray-500)">Assign To *</label>
              <select id={`${fieldId}-teamLeaderId`} required value={form.teamLeaderId} onChange={e => setForm({ ...form, teamLeaderId: e.target.value })} className="form-input w-full">
                <option value="">Select user</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${fieldId}-assignedAt`} className="mb-1 block text-xs font-medium text-(--gray-500)">Assigned Date</label>
              <DateInput id={`${fieldId}-assignedAt`} value={form.assignedAt} onChange={e => setForm({ ...form, assignedAt: e.target.value })} className="form-input w-full" />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-dashed border-(--card-border) bg-background px-3 py-2 text-sm text-(--gray-500) hover:bg-primary-light hover:text-primary">
                <Paperclip size={15} />
                <span>Attach files (Word, PDF, Excel, CSV, ZIP, images, code — any type, max 25MB each)</span>
                <input
                  type="file"
                  multiple
                  onChange={e => setAttachments(prev => [...prev, ...Array.from(e.target.files)])}
                  className="hidden"
                />
              </label>
              {attachments.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {attachments.map((f, i) => (
                    <li key={i} className="flex items-center gap-2 rounded-lg bg-background px-3 py-1.5 text-xs">
                      <Paperclip size={12} className="text-(--gray-500)" />
                      <span className="flex-1 truncate text-foreground">{f.name}</span>
                      <span className="text-(--gray-500)">{prettyFileSize(f.size)}</span>
                      <button
                        type="button"
                        onClick={() => setAttachments(prev => prev.filter((_, j) => j !== i))}
                        className="rounded p-0.5 text-(--gray-500) hover:text-red-600"
                        title="Remove"
                      >
                        <X size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex items-end gap-2 sm:col-span-2">
              <button type="submit" className="btn btn-primary">Create</button>
              <button type="button" onClick={() => { setShowForm(false); setFormError(''); setAttachments([]) }} className="btn btn-outline btn-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard label="Assigned" value={assigned} icon={ListTodo} iconBg="#2563eb" />
        <StatsCard label="Processing" value={processing} icon={ClockIcon} iconBg="#d97706" />
        <StatsCard label="Completed" value={completed} icon={CheckCircle2Icon} iconBg="#16a34a" />
        <StatsCard label="Overdue" value={overdue} icon={AlertTriangleIcon} iconBg={overdue > 0 ? '#dc2626' : '#9ca3af'} />
      </div>

      <DeadlineAlerts tasks={tasks} />

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-(--gray-500)" />
        <input
          placeholder="Search client or category..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="form-input pl-9 pr-3 text-sm outline-none focus:border-primary dark:focus:border-primary w-full sm:w-64 placeholder-(--gray-500) dark:placeholder-(--gray-500)"
        />
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {['', 'ASSIGNED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'REVISION'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === s ? 'bg-primary text-white' : 'bg-(--card-bg) text-(--menu-text) hover:bg-primary-light hover:text-primary border border-(--card-border)'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Task Cards */}
      <div className="space-y-3">
        {tasks.map(t => {
          const isOverdue = new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
          // Only show status-change buttons when the current leader is the
          // assignee of this task (matches BDM/member gating).
          const isAssignee = currentUser?.id === t.teamLeaderId
          const nextStatuses = isAssignee ? (ALLOWED_TRANSITIONS[t.status] || []) : []
          const isExpanded = expandedTask === t.id
          const files = taskFiles[t.id] || []

          return (
            <div key={t.id} className="card">
              {/* Task Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-medium text-foreground">{t.client?.clientName}</span>
                    <span className="rounded bg-background px-1.5 py-0.5 text-xs font-mono text-(--gray-500)">{t.client?.clientShortCode}</span>
                    <span className={`badge ${STATUS_COLORS[t.status]}`}>{t.status}</span>
                  </div>
                  <p className="text-sm text-foreground">
                    <span className="font-medium">{t.category}</span>
                    {t.service && <span className="text-(--gray-500)"> / {t.service}</span>}
                    {t.description && <> — {t.description}</>}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-(--gray-500)">
                    <span>Assigned by: {t.assignedBy?.name}</span>
                    {t.assignedAt && (
                      <span>Assigned: {new Date(t.assignedAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })}</span>
                    )}
                    <span className={isOverdue ? 'font-medium text-red-600 dark:text-red-400' : ''}>
                      Deadline: {new Date(t.deadline).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })}
                      {isOverdue && ' (overdue)'}
                    </span>
                    <span>Files: {t._count?.files || 0}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:ml-4">
                  {/* Status Change Buttons */}
                  {nextStatuses.map(status => (
                    <button
                      key={status}
                      onClick={() => handleStatusChange(t.id, status)}
                      disabled={updating === t.id}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                        status === 'COMPLETED'
                          ? 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900 dark:text-green-300 dark:hover:bg-green-800'
                          : status === 'PROCESSING'
                          ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-300 dark:hover:bg-yellow-800'
                          : status === 'ON_HOLD'
                          ? 'bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-900 dark:text-orange-300 dark:hover:bg-orange-800'
                          : 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900 dark:text-red-300 dark:hover:bg-red-800'
                      }`}
                    >
                      {updating === t.id ? '...' : status}
                    </button>
                  ))}

                  {/* Expand/Collapse */}
                  <button
                    onClick={() => toggleExpand(t.id)}
                    className="rounded p-1.5 text-(--gray-500) hover:bg-primary-light hover:text-foreground dark:hover:text-foreground"
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
              </div>

              {/* Expanded: Files + Upload */}
              {isExpanded && (
                <div className="border-t border-(--table-border) px-5 py-4">
                  {/* Upload */}
                  <div className="mb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="file"
                        onChange={e => { setUploadFile(e.target.files[0]); setUploadTaskId(t.id) }}
                        className="text-xs text-foreground file:mr-2 file:rounded-md file:border-0 file:bg-background file:px-2 file:py-1 file:text-xs file:font-medium file:text-foreground dark:file:bg-zinc-700 dark:file:text-zinc-300"
                      />
                      <button
                        onClick={() => handleFileUpload(t.id)}
                        disabled={!uploadFile || uploadTaskId !== t.id || uploading}
                        className="flex items-center gap-1 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 dark:bg-background dark:text-foreground dark:hover:bg-(--gray-100) disabled:opacity-50"
                      >
                        <Upload size={14} />
                        {uploading && uploadTaskId === t.id ? 'Uploading...' : 'Upload'}
                      </button>
                    </div>
                  </div>

                  {/* File List */}
                  {files.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-(--gray-500)">Uploaded Files</p>
                      {files.map(f => {
                        const fileName = f.filePath.split('/').pop().replace(/^\d+_/, '')
                        return (
                          <div key={f.id} className="flex items-center justify-between rounded-lg bg-background px-3 py-2">
                            <div>
                              <p className="text-sm text-foreground">{fileName}</p>
                              <p className="text-xs text-(--gray-500)">
                                by {f.uploader?.name} — {new Date(f.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <a
                              href={`/api/files/download/${f.id}`}
                              className="flex items-center gap-1 rounded bg-(--card-bg) px-2 py-1 text-xs font-medium text-(--gray-500) border border-(--card-border) hover:bg-primary-light"
                            >
                              <Download size={12} /> Download
                            </a>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-(--gray-500)">No files uploaded yet</p>
                  )}

                  {/* Activity Log */}
                  <div className="mt-4 border-t border-(--table-border) pt-4">
                    <ActivityLog taskId={t.id} />
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {tasks.length === 0 && (
          <EmptyState
            icon={ListTodo}
            title={filter ? `No ${filter.replace('_', ' ').toLowerCase()} tasks` : 'No tasks yet'}
            description={filter
              ? 'Try clearing the status filter to see other tasks.'
              : 'Create a task to delegate work to your team or track your own.'}
            action={!filter && (
              <button onClick={() => { setShowForm(true); setFormError('') }} className="btn btn-primary">
                <Plus size={16} /> Create Task
              </button>
            )}
          />
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}

export default function LeaderTasksPage() {
  return (
    <Suspense fallback={<div className="space-y-6"><div className="h-6 w-28 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} /></div>}>
      <LeaderTasksPageInner />
    </Suspense>
  )
}
