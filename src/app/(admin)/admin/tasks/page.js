'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, Pencil, Trash2, Search, FileText, ListTodo, Paperclip, X, UserCog, CircleDot } from 'lucide-react'
import BulkActionBar from '@/components/BulkActionBar'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import EmptyState from '@/components/EmptyState'
import GstDetailModal from '@/components/GstDetailModal'
import GstCategoryView, { isGstCategory } from '@/components/gst-category-router'
import ConfirmDialog from '@/components/ConfirmDialog'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'
import CategoryServiceSelect from '@/components/tasks/CategoryServiceSelect'
import { uploadTaskFiles, prettyFileSize } from '@/lib/uploadTaskFiles'
import ResponsiveTable from '@/components/mobile/ResponsiveTable'
import OverflowMenu from '@/components/mobile/OverflowMenu'

const EXPORT_COLUMNS = [
  { label: 'Client', accessor: t => t.client?.clientName || '' },
  { label: 'Code', accessor: t => t.client?.clientShortCode || '' },
  { label: 'Category', accessor: t => t.category },
  { label: 'Service', accessor: t => t.service || '' },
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
  const [confirmTask, setConfirmTask] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [selected, setSelected] = useState(() => new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkConfirm, setBulkConfirm] = useState(false)
  const [form, setForm] = useState({ clientId: '', bdmId: '', category: '', service: '', billingFrequency: '', description: '', deadline: '', teamLeaderId: '', assignedAt: '' })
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
    const [tasksData, clientsData, usersData] = await Promise.all([
      tasksRes.json(),
      clientsRes.json(),
      usersRes.json(),
    ])
    setTasks(tasksData.tasks || [])
    setTotalPages(tasksData.totalPages || 1)
    setTotal(tasksData.total || 0)
    setClients(clientsData.clients || [])
    setUsers(usersData.users || [])
    setLoading(false)
  }

  // Reset to page 1 when filters change — during render (not an effect), so we
  // don't trip the set-state-in-effect rule. Also clears any selection.
  const filterKey = `${filter}|${search}|${categoryParam}`
  const [lastFilterKey, setLastFilterKey] = useState(filterKey)
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey)
    setPage(1)
    setSelected(new Set())
  }

  useEffect(() => { fetchData() }, [filter, search, page, categoryParam])

  function resetForm() {
    setForm({ clientId: '', bdmId: '', category: '', service: '', billingFrequency: '', description: '', deadline: '', teamLeaderId: '', assignedAt: '' })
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
      service: task.service || '',
      billingFrequency: task.billingFrequency || '',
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

  function handleDelete(task) {
    setConfirmTask(task)
  }

  async function confirmDelete() {
    if (!confirmTask) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/tasks/${confirmTask.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Failed to delete')
        return
      }
      toast.success('Task deleted')
      setConfirmTask(null)
      fetchData()
    } finally {
      setDeleting(false)
    }
  }

  function toggleOne(key) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key); else next.add(key)
      return next
    })
  }
  function toggleAll(keys, allSelected) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allSelected) keys.forEach((k) => next.delete(k))
      else keys.forEach((k) => next.add(k))
      return next
    })
  }

  async function runBulk(action, value) {
    setBulkBusy(true)
    try {
      const res = await fetch('/api/tasks/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selected), action, value }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(data.error || 'Bulk action failed'); return }
      const n = data.updated ?? data.deleted ?? 0
      toast.success(`${n} task${n === 1 ? '' : 's'} ${action === 'delete' ? 'deleted' : 'updated'}`)
      setSelected(new Set())
      setBulkConfirm(false)
      fetchData()
    } finally {
      setBulkBusy(false)
    }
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
        <ExportButton
          columns={EXPORT_COLUMNS}
          rows={tasks}
          filename="tasks"
          title="Tasks Report"
          excelUrl={`/api/tasks/export?${new URLSearchParams({ ...(filter && { status: filter }), ...(search && { search }), ...(categoryParam && { category: categoryParam }) }).toString()}`}
        />
        <div className="relative w-full sm:w-auto">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-(--gray-500)" />
          <input
            placeholder="Search client or category..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input pl-9 pr-3 text-sm outline-none focus:border-primary dark:focus:border-primary w-full sm:w-64"
          />
        </div>
        {categoryParam === 'GST Registration' && (
          <button
            onClick={() => { setGstLockedClientId(''); setShowGstModal(true) }}
            className="flex items-center gap-2 rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-1.5 text-sm font-medium text-foreground hover:bg-primary-light hover:text-primary"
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
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === s ? 'bg-primary text-white' : 'bg-(--card-bg) text-(--menu-text) hover:bg-primary-light hover:text-primary border border-(--card-border)'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-foreground">{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
            {categoryParam === 'GST Registration' && form.clientId && !editingTask && (
              <button
                type="button"
                onClick={() => { setGstLockedClientId(form.clientId); setShowGstModal(true) }}
                className="flex items-center gap-2 rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-1.5 text-xs font-medium text-foreground hover:bg-primary-light hover:text-primary"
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
              className="form-input disabled:bg-background disabled:text-(--gray-500) dark:disabled:bg-(--card-bg)/50 dark:disabled:text-(--gray-500)"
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
            <CategoryServiceSelect
              category={form.category}
              service={form.service}
              billingFrequency={form.billingFrequency}
              onCategoryChange={val => setForm(f => ({ ...f, category: val }))}
              onServiceChange={val => setForm(f => ({ ...f, service: val }))}
              onBillingFrequencyChange={val => setForm(f => ({ ...f, billingFrequency: val }))}
              lockedCategory={categoryParam}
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
            <textarea
              placeholder="Description"
              required
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="form-input sm:col-span-2 placeholder-(--gray-500) dark:placeholder-(--gray-500)"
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
            )}
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="btn btn-primary">
                {editingTask ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg bg-background px-4 py-2 text-sm font-medium text-(--gray-500) hover:bg-(--gray-100) dark:bg-(--card-bg) dark:text-(--gray-500) dark:hover:bg-primary-light">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table — uses ResponsiveTable so the same data renders as a real
          table from md+ and as a stack of cards on mobile. */}
      <ResponsiveTable
        rows={tasks}
        rowKey={t => t.id}
        minTableWidth={700}
        selectable
        selectedKeys={selected}
        onToggle={toggleOne}
        onToggleAll={toggleAll}
        columns={[
          {
            key: 'client',
            label: 'Client',
            primary: true,
            cell: t => (
              <span>
                <span className="font-medium text-foreground">{t.client?.clientName}</span>
                <span className="ml-1.5 rounded bg-background px-1.5 py-0.5 text-xs font-mono text-(--gray-500)">{t.client?.clientShortCode}</span>
              </span>
            ),
          },
          { key: 'category', label: 'Category', subtitle: true, cell: t => t.category, className: 'text-(--gray-500)' },
          { key: 'service', label: 'Service', cell: t => t.service || '—', className: 'text-(--gray-500)' },
          {
            key: 'description', label: 'Description',
            cell: t => <span className="text-(--gray-500) max-w-50 truncate inline-block">{t.description}</span>,
          },
          { key: 'assignedBy', label: 'Assigned By', cell: t => t.assignedBy?.name || '—', className: 'text-(--gray-500)' },
          { key: 'teamLeader', label: 'Team Leader', cell: t => t.teamLeader?.name || '—', className: 'text-(--gray-500)' },
          {
            key: 'assignedAt', label: 'Assigned Date',
            cell: t => t.assignedAt ? new Date(t.assignedAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '—',
            className: 'text-(--gray-500) whitespace-nowrap',
          },
          {
            key: 'deadline', label: 'Deadline',
            cell: t => {
              const isOverdue = new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
              return (
                <span className={`whitespace-nowrap ${isOverdue ? 'font-medium text-red-600 dark:text-red-400' : 'text-(--gray-500)'}`}>
                  {new Date(t.deadline).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })}
                  {isOverdue && <span className="ml-1 text-xs">(overdue)</span>}
                </span>
              )
            },
          },
          {
            key: 'status', label: 'Status',
            cell: t => <span className={`badge ${STATUS_COLORS[t.status] || 'bg-background text-foreground'}`}>{t.status}</span>,
          },
          { key: 'files', label: 'Files', cell: t => t._count?.files || 0, className: 'text-(--gray-500)' },
        ]}
        actions={t => (
          <OverflowMenu>
            {t.status !== 'COMPLETED' && (
              <OverflowMenu.Item icon={Pencil} onClick={() => handleEdit(t)}>Edit</OverflowMenu.Item>
            )}
            <OverflowMenu.Item icon={Trash2} variant="danger" onClick={() => handleDelete(t)}>Delete</OverflowMenu.Item>
          </OverflowMenu>
        )}
        emptyState={(
          <div className="card">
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
          </div>
        )}
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} total={total} limit={10} />

      <BulkActionBar
        count={selected.size}
        onClear={() => setSelected(new Set())}
        actions={[
          { label: 'Mark completed', icon: CircleDot, onClick: () => runBulk('status', 'COMPLETED') },
          { label: 'Mark processing', icon: CircleDot, onClick: () => runBulk('status', 'PROCESSING') },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => setBulkConfirm(true) },
        ]}
      >
        <span className="flex items-center gap-1.5">
          <UserCog size={14} className="text-(--gray-500)" />
          <select
            defaultValue=""
            onChange={(e) => { if (e.target.value) { runBulk('reassign', e.target.value); e.target.value = '' } }}
            disabled={bulkBusy}
            className="rounded-lg border border-(--card-border) bg-(--card-bg) px-2 py-1.5 text-sm text-foreground"
          >
            <option value="">Reassign to…</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </span>
      </BulkActionBar>

      <ConfirmDialog
        open={!!confirmTask}
        title="Delete task"
        message={confirmTask ? `Delete task "${confirmTask.category}" for ${confirmTask.client?.clientName || 'this client'}? This cannot be undone.` : ''}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmTask(null)}
      />

      <ConfirmDialog
        open={bulkConfirm}
        title="Delete tasks"
        message={`Delete ${selected.size} selected task${selected.size === 1 ? '' : 's'}? This cannot be undone.`}
        confirmLabel="Delete"
        busy={bulkBusy}
        onConfirm={() => runBulk('delete')}
        onCancel={() => setBulkConfirm(false)}
      />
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
