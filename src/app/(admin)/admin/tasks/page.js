'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, Pencil, Trash2, Search, FileText, ListTodo, Paperclip, X } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import EmptyState from '@/components/EmptyState'
import GstDetailModal from '@/components/GstDetailModal'
import GstCategoryView, { isGstCategory } from '@/components/gst-category-router'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'
import { uploadTaskFiles, prettyFileSize } from '@/lib/uploadTaskFiles'

const EXPORT_COLUMNS = [
  { label: 'Client', accessor: t => t.client?.clientName || '' },
  { label: 'Code', accessor: t => t.client?.clientShortCode || '' },
  { label: 'Category', accessor: t => t.category },
  { label: 'Description', accessor: t => t.description },
  { label: 'Assigned By', accessor: t => t.assignedBy?.name || '' },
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

function AdminTasksPageInner() {
  const searchParams = useSearchParams()
  const categoryParam = searchParams.get('category') || ''

  // GST categories render dedicated tables; everything else falls through
  // to the generic Tasks list below.
  if (isGstCategory(categoryParam)) {
    return <GstCategoryView category={categoryParam} />
  }

  return <AdminTasksPageBody categoryParam={categoryParam} />
}

function AdminTasksPageBody({ categoryParam }) {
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
  const [form, setForm] = useState({ clientId: '', bdmId: '', category: '', description: '', deadline: '', teamLeaderId: '', assignedAt: '' })
  const [error, setError] = useState('')
  const [attachments, setAttachments] = useState([])
  const [showGstModal, setShowGstModal] = useState(false)
  const [gstLockedClientId, setGstLockedClientId] = useState('')
  const toast = useToast()

  async function fetchData() {
    const params = new URLSearchParams()
    if (filter) params.set('status', filter)
    if (search) params.set('search', search)
    if (categoryParam) params.set('category', categoryParam)
    params.set('page', String(page))
    params.set('limit', '10')
    const [tasksRes, clientsRes, usersRes] = await Promise.all([
      fetch(`/api/tasks?${params}`),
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
    setForm({ clientId: '', bdmId: '', category: '', description: '', deadline: '', teamLeaderId: '', assignedAt: '' })
    setEditingTask(null)
    setShowForm(false)
    setError('')
    setAttachments([])
  }

  function handleEdit(task) {
    setForm({
      clientId: task.client?.id || '',
      bdmId: task.assignedBy?.id || '',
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

    // Upload any selected attachments. Only on create (edit flow keeps the
    // existing per-task upload control on the row) and only when the task
    // POST returned an id.
    const newTaskId = data.task?.id
    if (!editingTask && newTaskId && attachments.length > 0) {
      const { ok, failed } = await uploadTaskFiles(newTaskId, attachments)
      if (failed.length > 0) {
        toast.error(`Task created. ${ok} file(s) uploaded, ${failed.length} failed: ${failed.map(f => f.name).join(', ')}`)
      } else {
        toast.success(`Task created with ${ok} attachment${ok === 1 ? '' : 's'}`)
      }
    } else {
      toast.success(editingTask ? 'Task updated' : 'Task created successfully')
    }
    resetForm()
    fetchData()
  }

  async function handleDelete(task) {
    const ok = window.confirm(`Delete task "${task.category}" for ${task.client?.clientName || 'this client'}? This cannot be undone.`)
    if (!ok) return
    const res = await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(data.error || 'Failed to delete')
      return
    }
    toast.success('Task deleted')
    fetchData()
  }

  // Auto-fill BDM when client is selected
  function handleClientChange(clientId) {
    const client = clients.find(c => c.id === clientId)
    setForm(f => ({
      ...f,
      clientId,
      bdmId: client?.bdm?.id || f.bdmId,
    }))
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-28 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
        <div className="flex gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-7 w-20 rounded-lg animate-pulse" style={{ background: 'var(--gray-100)' }} />
          ))}
        </div>
        <SkeletonTable rows={6} cols={8} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'CRM', 'Tasks']} title={categoryParam ? `${categoryParam} Tasks` : 'All Tasks'}>
        <ExportButton columns={EXPORT_COLUMNS} rows={tasks} filename="tasks" title="Tasks Report" />
        <div className="relative w-full sm:w-auto">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            placeholder="Search client or category..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)] w-full sm:w-64"
          />
        </div>
        {categoryParam === 'GST Registration' && (
          <button
            onClick={() => { setGstLockedClientId(''); setShowGstModal(true) }}
            className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
          >
            <FileText size={16} /> Add GST Detail
          </button>
        )}
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="flex items-center gap-2 btn btn-primary"
        >
          <Plus size={16} /> Create Task
        </button>
      </PageHeader>

      <GstDetailModal
        open={showGstModal}
        defaultClientId={gstLockedClientId}
        lockClient={!!gstLockedClientId}
        onClose={() => { setShowGstModal(false); setGstLockedClientId('') }}
        onSaved={() => toast.success('GST detail saved')}
      />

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
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[var(--foreground)]">{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
            {categoryParam === 'GST Registration' && form.clientId && !editingTask && (
              <button
                type="button"
                onClick={() => { setGstLockedClientId(form.clientId); setShowGstModal(true) }}
                className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
              >
                <FileText size={14} /> Add GST Detail
              </button>
            )}
          </div>
          {error && <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <select
              required
              value={form.clientId}
              onChange={e => handleClientChange(e.target.value)}
              disabled={!!editingTask}
              className="form-input disabled:bg-[var(--background)] disabled:text-[var(--gray-500)] dark:disabled:bg-[var(--card-bg)]/50 dark:disabled:text-[var(--gray-500)]"
            >
              <option value="">Select Client</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>
              ))}
            </select>
            <select
              required
              value={form.bdmId}
              onChange={e => setForm({ ...form, bdmId: e.target.value })}
              className="form-input"
            >
              <option value="">Assigned By</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </select>
            <input
              placeholder="Category (e.g. Logo Design)"
              required
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
              className="form-input placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)]"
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
                {editingTask ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)] dark:hover:bg-[var(--primary-light)]">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto card min-w-0">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Client</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Category</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Description</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Assigned By</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Team Leader</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Assigned Date</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Deadline</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)] whitespace-nowrap">Files</th>
              <th className="px-4 py-3 text-right font-semibold text-[var(--gray-500)] whitespace-nowrap">Actions</th>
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
                  <td className="px-4 py-3 text-[var(--gray-500)] max-w-[200px] truncate">{t.description}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{t.assignedBy?.name}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{t.teamLeader?.name}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)] whitespace-nowrap">
                    {t.assignedAt ? new Date(t.assignedAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '—'}
                  </td>
                  <td className={`px-4 py-3 whitespace-nowrap ${isOverdue ? 'font-medium text-red-600 dark:text-red-400' : 'text-[var(--gray-500)]'}`}>
                    {new Date(t.deadline).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })}
                    {isOverdue && <span className="ml-1 text-xs">(overdue)</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS_COLORS[t.status] || 'bg-[var(--background)] text-[var(--foreground)] dark:bg-[var(--card-bg)] dark:text-[var(--foreground)]'}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{t._count?.files || 0}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      {t.status !== 'COMPLETED' && (
                        <button onClick={() => handleEdit(t)} title="Edit" className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
                          <Pencil size={15} />
                        </button>
                      )}
                      <button onClick={() => handleDelete(t)} title="Delete" className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {tasks.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4">
                  <EmptyState
                    inline
                    icon={ListTodo}
                    title={filter ? `No ${filter.replace('_', ' ').toLowerCase()} tasks` : 'No tasks yet'}
                    description={filter
                      ? 'Try clearing the status filter to see other tasks.'
                      : 'Create a task to assign work to a team leader, BDM or member.'}
                    action={!filter && (
                      <button onClick={() => setShowForm(true)} className="btn btn-primary">
                        <Plus size={16} /> Create Task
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

export default function AdminTasksPage() {
  return (
    <Suspense fallback={<div className="space-y-6"><div className="h-6 w-28 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} /></div>}>
      <AdminTasksPageInner />
    </Suspense>
  )
}
