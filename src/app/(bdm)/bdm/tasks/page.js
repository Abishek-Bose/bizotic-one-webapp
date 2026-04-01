'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Upload, Search } from 'lucide-react'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const EXPORT_COLUMNS = [
  { label: 'Client', accessor: t => t.client?.clientName || '' },
  { label: 'Code', accessor: t => t.client?.clientShortCode || '' },
  { label: 'Category', accessor: t => t.category },
  { label: 'Team Leader', accessor: t => t.teamLeader?.name || '' },
  { label: 'Deadline', accessor: t => new Date(t.deadline).toLocaleDateString() },
  { label: 'Status', accessor: t => t.status },
  { label: 'Files', accessor: t => t._count?.files || 0 },
]

const STATUS_COLORS = {
  ASSIGNED: 'bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  PROCESSING: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  COMPLETED: 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300',
  ON_HOLD: 'bg-orange-50 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  REVISION: 'bg-red-50 text-red-600 dark:bg-red-900 dark:text-red-300',
}

export default function BdmTasksPage() {
  const [tasks, setTasks] = useState([])
  const [clients, setClients] = useState([])
  const [leaders, setLeaders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [form, setForm] = useState({ clientId: '', category: '', description: '', deadline: '', teamLeaderId: '' })
  const [error, setError] = useState('')
  const toast = useToast()

  // File upload state
  const [uploadTaskId, setUploadTaskId] = useState(null)
  const [uploadFile, setUploadFile] = useState(null)
  const [uploading, setUploading] = useState(false)

  async function fetchData() {
    const taskParams = new URLSearchParams()
    if (filter) taskParams.set('status', filter)
    if (search) taskParams.set('search', search)
    taskParams.set('page', String(page))
    taskParams.set('limit', '10')
    const [tasksRes, clientsRes, usersRes] = await Promise.all([
      fetch(`/api/tasks?${taskParams}`),
      fetch('/api/clients?limit=100'),
      fetch('/api/users?role=team_leader&limit=100'),
    ])
    const tasksData = await tasksRes.json()
    const clientsData = await clientsRes.json()
    const usersData = await usersRes.json()
    setTasks(tasksData.tasks || [])
    setTotalPages(tasksData.totalPages || 1)
    setClients(clientsData.clients || [])
    setLeaders(usersData.users || [])
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [filter, search, page])
  useEffect(() => { setPage(1) }, [filter, search])

  function resetForm() {
    setForm({ clientId: '', category: '', description: '', deadline: '', teamLeaderId: '' })
    setEditingTask(null)
    setShowForm(false)
    setError('')
  }

  function handleEdit(task) {
    setForm({
      clientId: task.client?.id || '',
      category: task.category,
      description: task.description,
      deadline: task.deadline?.split('T')[0] || '',
      teamLeaderId: task.teamLeader?.id || '',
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

    toast.success(editingTask ? 'Task updated' : 'Task assigned successfully')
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
          <div className="h-6 w-28 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
          <div className="h-9 w-32 rounded-lg bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        </div>
        <SkeletonTable rows={5} cols={7} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">My Tasks</h1>
        <div className="flex flex-wrap items-center gap-3">
        <ExportButton columns={EXPORT_COLUMNS} rows={tasks} filename="my-tasks" title="My Tasks Report" />
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus size={16} /> Assign Task
        </button>
        </div>
      </div>

      <DeadlineAlerts tasks={tasks} />

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
        <input
          placeholder="Search client or category..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 w-full sm:w-64 placeholder-zinc-400 dark:placeholder-zinc-500"
        />
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {['', 'ASSIGNED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'REVISION'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === s ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'}`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h2 className="mb-4 text-sm font-bold text-zinc-900 dark:text-zinc-100">{editingTask ? 'Edit Task' : 'Assign New Task'}</h2>
          {error && <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <select
              required
              value={form.clientId}
              onChange={e => setForm({ ...form, clientId: e.target.value })}
              disabled={!!editingTask}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 disabled:bg-zinc-50 disabled:text-zinc-400 dark:disabled:bg-zinc-800/50 dark:disabled:text-zinc-500"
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
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 placeholder-zinc-400 dark:placeholder-zinc-500"
            />
            <textarea
              placeholder="Description"
              required
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 sm:col-span-2 placeholder-zinc-400 dark:placeholder-zinc-500"
              rows={3}
            />
            <input
              type="date"
              required
              value={form.deadline}
              onChange={e => setForm({ ...form, deadline: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <select
              required
              value={form.teamLeaderId}
              onChange={e => setForm({ ...form, teamLeaderId: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            >
              <option value="">Assign Team Leader</option>
              {leaders.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200">
                {editingTask ? 'Update' : 'Assign'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Client</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Category</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Team Leader</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Deadline</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Files</th>
              <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(t => {
              const isOverdue = new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
              return (
                <tr key={t.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                  <td className="px-4 py-3">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">{t.client?.clientName}</span>
                    <span className="ml-1.5 rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-xs font-mono text-zinc-500 dark:text-zinc-400">{t.client?.clientShortCode}</span>
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{t.category}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{t.teamLeader?.name}</td>
                  <td className={`px-4 py-3 ${isOverdue ? 'font-medium text-red-600 dark:text-red-400' : 'text-zinc-600 dark:text-zinc-400'}`}>
                    {new Date(t.deadline).toLocaleDateString()}
                    {isOverdue && <span className="ml-1 text-xs">(overdue)</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[t.status]}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">{t._count?.files || 0}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      {t.status === 'ASSIGNED' && (
                        <button onClick={() => handleEdit(t)} className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300">
                          <Pencil size={15} />
                        </button>
                      )}
                      <button
                        onClick={() => setUploadTaskId(uploadTaskId === t.id ? null : t.id)}
                        className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300"
                      >
                        <Upload size={15} />
                      </button>
                    </div>
                    {uploadTaskId === t.id && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          type="file"
                          onChange={e => setUploadFile(e.target.files[0])}
                          className="text-xs text-zinc-700 dark:text-zinc-300 file:mr-2 file:rounded-md file:border-0 file:bg-zinc-100 file:px-2 file:py-1 file:text-xs file:font-medium file:text-zinc-700 dark:file:bg-zinc-700 dark:file:text-zinc-300"
                        />
                        <button
                          onClick={() => handleFileUpload(t.id)}
                          disabled={!uploadFile || uploading}
                          className="rounded bg-zinc-900 px-2 py-1 text-xs text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 disabled:opacity-50"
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
              <tr><td colSpan={7} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No tasks found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
