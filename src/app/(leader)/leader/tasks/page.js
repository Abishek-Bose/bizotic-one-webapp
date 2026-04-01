'use client'

import { useState, useEffect } from 'react'
import { Upload, Download, ChevronDown, ChevronUp, Search } from 'lucide-react'
import DeadlineAlerts from '@/components/DeadlineAlerts'
import ActivityLog from '@/components/ActivityLog'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'

const STATUS_COLORS = {
  ASSIGNED: 'bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  PROCESSING: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  COMPLETED: 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300',
  ON_HOLD: 'bg-orange-50 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  REVISION: 'bg-red-50 text-red-600 dark:bg-red-900 dark:text-red-300',
}

const ALLOWED_TRANSITIONS = {
  ASSIGNED: ['PROCESSING'],
  PROCESSING: ['COMPLETED', 'ON_HOLD', 'REVISION'],
  ON_HOLD: ['PROCESSING'],
  REVISION: ['PROCESSING'],
  COMPLETED: [],
}

export default function LeaderTasksPage() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [expandedTask, setExpandedTask] = useState(null)
  const [updating, setUpdating] = useState(null)
  const toast = useToast()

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
    params.set('page', String(page))
    params.set('limit', '10')
    const res = await fetch(`/api/tasks?${params}`)
    const data = await res.json()
    setTasks(data.tasks || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  useEffect(() => { fetchTasks() }, [filter, search, page])
  useEffect(() => { setPage(1) }, [filter, search])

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
        <div className="h-6 w-28 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonTable rows={4} cols={5} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">My Tasks</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Assigned</p>
          <p className="text-lg font-bold text-blue-700">{assigned}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Processing</p>
          <p className="text-lg font-bold text-yellow-700">{processing}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Completed</p>
          <p className="text-lg font-bold text-green-700">{completed}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Overdue</p>
          <p className={`text-lg font-bold ${overdue > 0 ? 'text-red-600 dark:text-red-400' : 'text-zinc-400 dark:text-zinc-500'}`}>{overdue}</p>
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

      {/* Task Cards */}
      <div className="space-y-3">
        {tasks.map(t => {
          const isOverdue = new Date(t.deadline) < new Date() && t.status !== 'COMPLETED'
          const nextStatuses = ALLOWED_TRANSITIONS[t.status] || []
          const isExpanded = expandedTask === t.id
          const files = taskFiles[t.id] || []

          return (
            <div key={t.id} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              {/* Task Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">{t.client?.clientName}</span>
                    <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-xs font-mono text-zinc-500 dark:text-zinc-400">{t.client?.clientShortCode}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[t.status]}`}>{t.status}</span>
                  </div>
                  <p className="text-sm text-zinc-700 dark:text-zinc-300"><span className="font-medium">{t.category}</span> — {t.description}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Assigned by: {t.assignedBy?.name}</span>
                    <span className={isOverdue ? 'font-medium text-red-600 dark:text-red-400' : ''}>
                      Deadline: {new Date(t.deadline).toLocaleDateString()}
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
                    className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300"
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
              </div>

              {/* Expanded: Files + Upload */}
              {isExpanded && (
                <div className="border-t border-zinc-100 dark:border-zinc-800 px-5 py-4">
                  {/* Upload */}
                  <div className="mb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="file"
                        onChange={e => { setUploadFile(e.target.files[0]); setUploadTaskId(t.id) }}
                        className="text-xs text-zinc-700 dark:text-zinc-300 file:mr-2 file:rounded-md file:border-0 file:bg-zinc-100 file:px-2 file:py-1 file:text-xs file:font-medium file:text-zinc-700 dark:file:bg-zinc-700 dark:file:text-zinc-300"
                      />
                      <button
                        onClick={() => handleFileUpload(t.id)}
                        disabled={!uploadFile || uploadTaskId !== t.id || uploading}
                        className="flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 disabled:opacity-50"
                      >
                        <Upload size={14} />
                        {uploading && uploadTaskId === t.id ? 'Uploading...' : 'Upload'}
                      </button>
                    </div>
                  </div>

                  {/* File List */}
                  {files.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Uploaded Files</p>
                      {files.map(f => {
                        const fileName = f.filePath.split('/').pop().replace(/^\d+_/, '')
                        return (
                          <div key={f.id} className="flex items-center justify-between rounded-lg bg-zinc-50 dark:bg-zinc-800/50 px-3 py-2">
                            <div>
                              <p className="text-sm text-zinc-700 dark:text-zinc-300">{fileName}</p>
                              <p className="text-xs text-zinc-400 dark:text-zinc-500">
                                by {f.uploader?.name} — {new Date(f.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <a
                              href={`/api/files/download/${f.id}`}
                              className="flex items-center gap-1 rounded bg-white dark:bg-zinc-900 px-2 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <Download size={12} /> Download
                            </a>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">No files uploaded yet</p>
                  )}

                  {/* Activity Log */}
                  <div className="mt-4 border-t border-zinc-100 dark:border-zinc-800 pt-4">
                    <ActivityLog taskId={t.id} />
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {tasks.length === 0 && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-5 py-8 text-center text-sm text-zinc-400 dark:text-zinc-500">
            No tasks found
          </div>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
