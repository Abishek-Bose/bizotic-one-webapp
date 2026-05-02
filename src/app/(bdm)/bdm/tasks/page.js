'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, Pencil, Upload, Search, ListTodo, Paperclip, X } from 'lucide-react'
import { uploadTaskFiles, prettyFileSize } from '@/lib/uploadTaskFiles'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import { useUser } from '@/components/UserContext'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'
import GstCategoryView, { isGstCategory } from '@/components/gst-category-router'

const ALLOWED_TRANSITIONS = {
  ASSIGNED: ['PROCESSING'],
  PROCESSING: ['COMPLETED', 'ON_HOLD', 'REVISION'],
  ON_HOLD: ['PROCESSING'],
  REVISION: ['PROCESSING'],
  COMPLETED: [],
}

const EXPORT_COLUMNS = [
  { label: 'Client', accessor: t => t.client?.clientName || '' },
  { label: 'Code', accessor: t => t.client?.clientShortCode || '' },
  { label: 'Category', accessor: t => t.category },
  { label: 'Team Leader', accessor: t => t.teamLeader?.name || '' },
  { label: 'Assigned Date', accessor: t => t.assignedAt ? new Date(t.assignedAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '' },
  { label: 'Deadline', accessor: t => new Date(t.deadline).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) },
  { label: 'Status', accessor: t => t.status },
  { label: 'Files', accessor: t => t._count?.files || 0 },
]

const STATUS_COLORS = {
  ASSIGNED: 'badge-info',
  PROCESSING: 'badge-warning',
  COMPLETED: 'badge-success',
  ON_HOLD: 'badge-secondary',
  REVISION: 'badge-danger',
}

function BdmTasksPageInner() {
  const searchParams = useSearchParams()
  const categoryParam = searchParams.get('category') || ''

  if (isGstCategory(categoryParam)) {
    return <GstCategoryView category={categoryParam} />
  }
  return <BdmTasksPageBody categoryParam={categoryParam} />
}

function BdmTasksPageBody({ categoryParam }) {
  const [tasks, setTasks] = useState([])
  const [clients, setClients] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [form, setForm] = useState({ clientId: '', category: '', description: '', deadline: '', teamLeaderId: '', assignedAt: '' })
  const [error, setError] = useState('')
  const [attachments, setAttachments] = useState([])
  const [updating, setUpdating] = useState(null)
  const toast = useToast()
  const { user: currentUser } = useUser()

  // File upload state
  const [uploadTaskId, setUploadTaskId] = useState(null)
  const [uploadFile, setUploadFile] = useState(null)
  const [uploading, setUploading] = useState(false)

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
    fetchData()
  }

  async function fetchData() {
    const taskParams = new URLSearchParams()
    if (filter) taskParams.set('status', filter)
    if (search) taskParams.set('search', search)
    if (categoryParam) taskParams.set('category', categoryParam)
    taskParams.set('page', String(page))
    taskParams.set('limit', '10')
    const [tasksRes, clientsRes, usersRes] = await Promise.all([
      fetch(`/api/tasks?${taskParams}`),
      fetch('/api/clients?limit=100&picker=true'),
      fetch('/api/users?limit=200&excludeAdmin=true'),
    ])
    const tasksData = await tasksRes.json()
    const clientsData = await clientsRes.json()
    const usersData = await usersRes.json()
    setTasks(tasksData.tasks || [])
    setTotalPages(tasksData.totalPages || 1)
    setClients(clientsData.clients || [])
    setUsers(usersData.users || [])
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [filter, search, page, categoryParam])
  useEffect(() => { setPage(1) }, [filter, search, categoryParam])

  function resetForm() {
    setForm({ clientId: '', category: '', description: '', deadline: '', teamLeaderId: '', assignedAt: '' })
    setEditingTask(null)
    setShowForm(false)
    setError('')
    setAttachments([])
  }

  function handleEdit(task) {
    setForm({
      clientId: task.client?.id || '',
      category: task.category,
      description: task.description,
      deadline: task.deadline?.split('T')[0] || '',
      teamLeaderId: task.teamLeader?.id || '',
      assignedAt: task.assignedAt ? String(task.assignedAt).slice(0, 10) : '',
    })
    setEditingTask(task)
    setShowForm(true)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const url = editingTask ? `/api/tasks/${editingTask.id}` : '/api/tasks'
    const method = editingTask ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error)
      return
    }

    const newTaskId = data.task?.id
    if (!editingTask && newTaskId && attachments.length > 0) {
      const { ok, failed } = await uploadTaskFiles(newTaskId, attachments)
      if (failed.length > 0) {
        toast.error(`Task assigned. ${ok} file(s) uploaded, ${failed.length} failed: ${failed.map(f => f.name).join(', ')}`)
      } else {
        toast.success(`Task assigned with ${ok} attachment${ok === 1 ? '' : 's'}`)
      }
    } else {
      toast.success(editingTask ? 'Task updated' : 'Task assigned successfully')
    }
    resetForm()
    fetchData()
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
      fetchData()
    } else {
      const data = await res.json()
      toast.error(data.error || 'Upload failed')
    }
    setUploading(false)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 w-28 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
          <div className="h-9 w-32 rounded-lg animate-pulse" style={{ background: 'var(--gray-100)' }} />
        </div>
        <SkeletonTable rows={5} cols={7} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'CRM', 'Tasks']} title={categoryParam ? `${categoryParam} Tasks` : 'My Tasks'}>
        <ExportButton columns={EXPORT_COLUMNS} rows={tasks} filename="my-tasks" title="My Tasks Report" />
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="flex items-center gap-2 btn btn-primary"
        >
          <Plus size={16} /> Assign Task
        </button>
      </PageHeader>

      <DeadlineAlerts tasks={tasks} />

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
        <input
          placeholder="Search client or category..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="form-input pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)] w-full sm:w-64 placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)]"
        />
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {['', 'ASSIGNED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'REVISION'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === s ? 'bg-[var(--primary)] text-white' : 'bg-[var(--card-bg)] text-[var(--menu-text)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] border border-[var(--card-border)]'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <div className="card p-5">
          <h2 className="mb-4 text-sm font-bold text-[var(--foreground)]">{editingTask ? 'Edit Task' : 'Assign New Task'}</h2>
          {error && <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <select
              required
              value={form.clientId}
              onChange={e => setForm({ ...form, clientId: e.target.value })}
              disabled={!!editingTask}
              className="form-input disabled:bg-[var(--background)] disabled:text-[var(--gray-500)] dark:disabled:bg-[var(--card-bg)]/50 dark:disabled:text-[var(--gray-500)]"
            >
              <option value="">Select Client</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>
              ))}
            </select>
            <input
              placeholder="Category (e.g. Logo Design)"
              required
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
              className="form-input placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)]"
            />
            <textarea
              placeholder="Description"
              required
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="form-input sm:col-span-2 placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)]"
              rows={3}
            />
            <DateInput
              required
              value={form.deadline}
              onChange={e => setForm({ ...form, deadline: e.target.value })}
              placeholder="Deadline (DD-MM-YYYY)"
              className="form-input"
            />
            <select
              required
              value={form.teamLeaderId}
              onChange={e => setForm({ ...form, teamLeaderId: e.target.value })}
              className="form-input"
            >
              <option value="">Assign To</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </select>
            <DateInput
              value={form.assignedAt}
              onChange={e => setForm({ ...form, assignedAt: e.target.value })}
              placeholder="Assigned Date (DD-MM-YYYY)"
              className="form-input"
            />
            {!editingTask && (
              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-dashed border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]">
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
                      <li key={i} className="flex items-center gap-2 rounded-lg bg-[var(--background)] px-3 py-1.5 text-xs">
                        <Paperclip size={12} className="text-[var(--gray-500)]" />
                        <span className="flex-1 truncate text-[var(--foreground)]">{f.name}</span>
                        <span className="text-[var(--gray-500)]">{prettyFileSize(f.size)}</span>
                        <button
                          type="button"
                          onClick={() => setAttachments(prev => prev.filter((_, j) => j !== i))}
                          className="rounded p-0.5 text-[var(--gray-500)] hover:text-red-600"
                          title="Remove"
                        >
                          <X size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="btn btn-primary">
                {editingTask ? 'Update' : 'Assign'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)] dark:hover:bg-[var(--primary-light)]">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto card">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Client</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Category</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Team Leader</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Assigned Date</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Deadline</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Files</th>
              <th className="px-4 py-3 text-right font-semibold text-[var(--gray-500)]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(t => {
              const isOverdue = new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
              return (
                <tr key={t.id} className="table-row">
                  <td className="px-4 py-3">
                    <span className="font-medium text-[var(--foreground)]">{t.client?.clientName}</span>
                    <span className="ml-1.5 rounded bg-[var(--background)] px-1.5 py-0.5 text-xs font-mono text-[var(--gray-500)]">{t.client?.clientShortCode}</span>
                  </td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{t.category}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{t.teamLeader?.name}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)] whitespace-nowrap">
                    {t.assignedAt ? new Date(t.assignedAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '—'}
                  </td>
                  <td className={`px-4 py-3 whitespace-nowrap ${isOverdue ? 'font-medium text-red-600 dark:text-red-400' : 'text-[var(--gray-500)]'}`}>
                    {new Date(t.deadline).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })}
                    {isOverdue && <span className="ml-1 text-xs">(overdue)</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS_COLORS[t.status]}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{t._count?.files || 0}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-wrap justify-end items-center gap-1">
                      {/* Status-change buttons only when the current BDM is the
                          assignee of this task (someone else delegated work to me). */}
                      {currentUser?.id === t.teamLeaderId && (ALLOWED_TRANSITIONS[t.status] || []).map(status => (
                        <button
                          key={status}
                          onClick={() => handleStatusChange(t.id, status)}
                          disabled={updating === t.id}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                            status === 'COMPLETED'
                              ? 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900 dark:text-green-300 dark:hover:bg-green-800'
                              : status === 'PROCESSING'
                              ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-300 dark:hover:bg-yellow-800'
                              : status === 'ON_HOLD'
                              ? 'bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-900 dark:text-orange-300 dark:hover:bg-orange-800'
                              : 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900 dark:text-red-300 dark:hover:bg-red-800'
                          }`}
                        >
                          {status === 'PROCESSING' && t.status === 'ASSIGNED' ? 'Start' : status.replace('_', ' ')}
                        </button>
                      ))}
                      {t.status === 'ASSIGNED' && currentUser?.id === t.assignedById && (
                        <button onClick={() => handleEdit(t)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
                          <Pencil size={15} />
                        </button>
                      )}
                      <button
                        onClick={() => setUploadTaskId(uploadTaskId === t.id ? null : t.id)}
                        className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"
                      >
                        <Upload size={15} />
                      </button>
                    </div>
                    {uploadTaskId === t.id && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          type="file"
                          onChange={e => setUploadFile(e.target.files[0])}
                          className="text-xs text-[var(--foreground)] file:mr-2 file:rounded-md file:border-0 file:bg-[var(--background)] file:px-2 file:py-1 file:text-xs file:font-medium file:text-[var(--foreground)] dark:file:bg-zinc-700 dark:file:text-zinc-300"
                        />
                        <button
                          onClick={() => handleFileUpload(t.id)}
                          disabled={!uploadFile || uploading}
                          className="rounded bg-[var(--foreground)] px-2 py-1 text-xs text-white hover:opacity-90 dark:bg-[var(--background)] dark:text-[var(--foreground)] dark:hover:bg-[var(--gray-100)] disabled:opacity-50"
                        >
                          {uploading ? 'Uploading...' : 'Upload'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
            {tasks.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4">
                  <EmptyState
                    inline
                    icon={ListTodo}
                    title={filter ? `No ${filter.replace('_', ' ').toLowerCase()} tasks` : 'No tasks yet'}
                    description={filter
                      ? 'Try clearing the status filter to see other tasks.'
                      : 'Create a task to delegate work or track deliverables for a client.'}
                    action={!filter && (
                      <button onClick={() => setShowForm(true)} className="btn btn-primary">
                        <Plus size={16} /> Assign Task
                      </button>
                    )}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}

export default function BdmTasksPage() {
  return (
    <Suspense fallback={<div className="space-y-6"><div className="h-6 w-28 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} /></div>}>
      <BdmTasksPageInner />
    </Suspense>
  )
}
