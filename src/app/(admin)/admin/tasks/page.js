'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, Pencil, Search, FileText } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import GstDetailModal from '@/components/GstDetailModal'
import GstFilingsTable from '@/components/gst-filings/GstFilingsTable'
import GstSuspendTable from '@/components/gst-suspend/GstSuspendTable'
import GstNoticeTable from '@/components/gst-notice/GstNoticeTable'
import GstWorkflowTable from '@/components/gst-workflow/GstWorkflowTable'
import PageHeader from '@/components/PageHeader'

// These GST sub-categories use the dedicated GST Filings model + UI
// instead of the generic Tasks table.
const GST_FILING_CATEGORY_MAP = {
  'GSTR1 Filling': 'GSTR1',
  'GSTR1(QRMP)': 'GSTR1_QRMP',
  'GSTR3B Filling': 'GSTR3B',
  'GSTR3B(QRMP)': 'GSTR3B_QRMP',
  'GST Composition Filling': 'GST_COMPOSITION',
  'GSTR 9': 'GSTR9',
  'GSTR 9C': 'GSTR9C',
  'TDS-GST': 'TDS_GST',
}

// GST Suspend uses its own model + UI.
const GST_SUSPEND_CATEGORY = 'GST Suspend'

// GST Notice uses its own model + UI.
const GST_NOTICE_CATEGORY = 'GST Notice'

// Lightweight workflow trackers (registration / cancel / form 10) share a
// single GstWorkflowTable; their per-category configs follow.
const GST_REGISTRATION_CATEGORY = 'GST Registration'
const GST_CANCEL_CATEGORY = 'GST Cancel'
const FORM_10_CATEGORY = 'Form 10'

const GST_REGISTRATION_CONFIG = {
  title: 'GST Registration',
  breadcrumb: ['Home', 'GST', 'Registration'],
  apiBase: '/api/gst-registrations',
  statuses: ['PENDING', 'ARN_GENERATED', 'APPROVED', 'REJECTED', 'CLARIFICATION_SOUGHT'],
  columns: [
    { key: 'clientName', label: 'Client Name', cellClassName: 'font-medium text-[var(--foreground)]' },
    { key: 'firmName', label: 'Firm Name' },
    { key: 'arn', label: 'ARN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'gstNo', label: 'GSTIN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'mobileNo', label: 'Mobile' },
    { key: 'businessType', label: 'Business Type' },
    { key: 'applicationDate', label: 'Applied On', type: 'date' },
    { key: 'approvalDate', label: 'Approved On', type: 'date' },
    { key: 'status', label: 'Status', type: 'status' },
  ],
  fields: [
    { name: 'clientName', label: 'Client Name', required: true, placeholder: 'e.g. Acme Traders' },
    { name: 'firmName', label: 'Firm Name' },
    { name: 'mobileNo', label: 'Mobile No.' },
    { name: 'email', label: 'Email' },
    { name: 'arn', label: 'ARN', mono: true, placeholder: 'AA0000…' },
    { name: 'gstNo', label: 'GSTIN (once approved)', mono: true },
    { name: 'businessType', label: 'Business Type', placeholder: 'Proprietorship / Partnership / Pvt Ltd …' },
    { name: 'state', label: 'State' },
    { name: 'principalPlace', label: 'Principal Place of Business', fullWidth: true },
    { name: 'applicationDate', label: 'Application Date', type: 'date', required: true },
    { name: 'approvalDate', label: 'Approval Date', type: 'date' },
    { name: 'rejectionDate', label: 'Rejection Date', type: 'date' },
    { name: 'status', label: 'Status', type: 'select', required: true,
      options: ['PENDING', 'ARN_GENERATED', 'APPROVED', 'REJECTED', 'CLARIFICATION_SOUGHT'] },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true },
  ],
}

const GST_CANCEL_CONFIG = {
  title: 'GST Cancel',
  breadcrumb: ['Home', 'GST', 'Cancel'],
  apiBase: '/api/gst-cancels',
  statuses: ['REQUESTED', 'ARN_GENERATED', 'CANCELLED', 'REJECTED', 'REVOKED'],
  columns: [
    { key: 'clientName', label: 'Client Name', cellClassName: 'font-medium text-[var(--foreground)]' },
    { key: 'firmName', label: 'Firm Name' },
    { key: 'gstNo', label: 'GSTIN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'arn', label: 'Cancel ARN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'requestDate', label: 'Requested On', type: 'date' },
    { key: 'effectiveDate', label: 'Effective On', type: 'date' },
    { key: 'revokedDate', label: 'Revoked On', type: 'date' },
    { key: 'status', label: 'Status', type: 'status' },
  ],
  fields: [
    { name: 'clientName', label: 'Client Name', required: true },
    { name: 'firmName', label: 'Firm Name' },
    { name: 'gstNo', label: 'GSTIN', mono: true, required: false },
    { name: 'mobileNo', label: 'Mobile No.' },
    { name: 'arn', label: 'Cancel ARN', mono: true },
    { name: 'requestDate', label: 'Request Date', type: 'date', required: true },
    { name: 'effectiveDate', label: 'Effective Date', type: 'date' },
    { name: 'revokedDate', label: 'Revoked Date', type: 'date' },
    { name: 'reason', label: 'Reason', fullWidth: true,
      placeholder: 'e.g. Business closed, Voluntary, Non-compliance, …' },
    { name: 'status', label: 'Status', type: 'select', required: true,
      options: ['REQUESTED', 'ARN_GENERATED', 'CANCELLED', 'REJECTED', 'REVOKED'] },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true },
  ],
}

const FORM_10_CONFIG = {
  title: 'GST Form 10',
  breadcrumb: ['Home', 'GST', 'Form 10'],
  apiBase: '/api/form10',
  statuses: ['PENDING', 'FILED', 'APPROVED', 'REJECTED'],
  columns: [
    { key: 'clientName', label: 'Client Name', cellClassName: 'font-medium text-[var(--foreground)]' },
    { key: 'firmName', label: 'Firm Name' },
    { key: 'gstNo', label: 'GSTIN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'cancelledOn', label: 'Cancelled On', type: 'date' },
    { key: 'dueDate', label: 'Due Date', type: 'date' },
    { key: 'filedDate', label: 'Filed Date', type: 'date' },
    { key: 'arn', label: 'ARN', cellClassName: 'text-[var(--gray-500)] font-mono text-xs' },
    { key: 'status', label: 'Status', type: 'status' },
  ],
  fields: [
    { name: 'clientName', label: 'Client Name', required: true },
    { name: 'firmName', label: 'Firm Name' },
    { name: 'gstNo', label: 'GSTIN', mono: true },
    { name: 'mobileNo', label: 'Mobile No.' },
    { name: 'cancelledOn', label: 'Cancelled On', type: 'date', required: true },
    { name: 'dueDate', label: 'Due Date', type: 'date', required: true,
      placeholder: '3 months after cancellation' },
    { name: 'filedDate', label: 'Filed Date', type: 'date' },
    { name: 'arn', label: 'ARN', mono: true },
    { name: 'status', label: 'Status', type: 'select', required: true,
      options: ['PENDING', 'FILED', 'APPROVED', 'REJECTED'] },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true },
  ],
}

const EXPORT_COLUMNS = [
  { label: 'Client', accessor: t => t.client?.clientName || '' },
  { label: 'Code', accessor: t => t.client?.clientShortCode || '' },
  { label: 'Category', accessor: t => t.category },
  { label: 'Description', accessor: t => t.description },
  { label: 'Assigned By', accessor: t => t.assignedBy?.name || '' },
  { label: 'Team Leader', accessor: t => t.teamLeader?.name || '' },
  { label: 'Deadline', accessor: t => new Date(t.deadline).toLocaleDateString() },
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
  const gstFilingType = GST_FILING_CATEGORY_MAP[categoryParam]

  // GST filing categories use a completely different UI (own data model + Excel import)
  if (gstFilingType) {
    return <GstFilingsTable filingType={gstFilingType} title={`${categoryParam} Tasks`} />
  }

  // GST Suspend has its own dedicated model + UI
  if (categoryParam === GST_SUSPEND_CATEGORY) {
    return <GstSuspendTable title="GST Suspend" />
  }

  // GST Notice has its own dedicated model + UI
  if (categoryParam === GST_NOTICE_CATEGORY) {
    return <GstNoticeTable title="GST Notice" />
  }

  // Lightweight workflow trackers — registration / cancel / form 10
  if (categoryParam === GST_REGISTRATION_CATEGORY) {
    return <GstWorkflowTable config={GST_REGISTRATION_CONFIG} />
  }
  if (categoryParam === GST_CANCEL_CATEGORY) {
    return <GstWorkflowTable config={GST_CANCEL_CONFIG} />
  }
  if (categoryParam === FORM_10_CATEGORY) {
    return <GstWorkflowTable config={FORM_10_CONFIG} />
  }

  return <AdminTasksPageBody categoryParam={categoryParam} />
}

function AdminTasksPageBody({ categoryParam }) {
  const [tasks, setTasks] = useState([])
  const [clients, setClients] = useState([])
  const [bdms, setBdms] = useState([])
  const [leaders, setLeaders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [form, setForm] = useState({ clientId: '', bdmId: '', category: '', description: '', deadline: '', teamLeaderId: '' })
  const [error, setError] = useState('')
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
    const [tasksRes, clientsRes, bdmRes, leadersRes] = await Promise.all([
      fetch(`/api/tasks?${params}`),
      fetch('/api/clients?limit=100'),
      fetch('/api/users?role=bdm&limit=100'),
      fetch('/api/users?role=team_leader&limit=100'),
    ])
    const tasksData = await tasksRes.json()
    const clientsData = await clientsRes.json()
    const bdmData = await bdmRes.json()
    const leadersData = await leadersRes.json()
    setTasks(tasksData.tasks || [])
    setTotalPages(tasksData.totalPages || 1)
    setClients(clientsData.clients || [])
    setBdms(bdmData.users || [])
    setLeaders(leadersData.users || [])
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [filter, search, page, categoryParam])
  useEffect(() => { setPage(1) }, [filter, search, categoryParam])

  function resetForm() {
    setForm({ clientId: '', bdmId: '', category: '', description: '', deadline: '', teamLeaderId: '' })
    setEditingTask(null)
    setShowForm(false)
    setError('')
  }

  function handleEdit(task) {
    setForm({
      clientId: task.client?.id || '',
      bdmId: task.assignedBy?.id || '',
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

    toast.success(editingTask ? 'Task updated' : 'Task created successfully')
    resetForm()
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
            className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-1.5 pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)] w-full sm:w-64"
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
              <option value="">Assign BDM</option>
              {bdms.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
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
              <option value="">Assign Team Leader</option>
              {leaders.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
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
            <input
              type="date"
              required
              value={form.deadline}
              onChange={e => setForm({ ...form, deadline: e.target.value })}
              className="form-input"
            />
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
                  <td className={`px-4 py-3 ${isOverdue ? 'font-medium text-red-600 dark:text-red-400' : 'text-[var(--gray-500)]'}`}>
                    {new Date(t.deadline).toLocaleDateString()}
                    {isOverdue && <span className="ml-1 text-xs">(overdue)</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[t.status] || 'bg-[var(--background)] text-[var(--foreground)] dark:bg-[var(--card-bg)] dark:text-[var(--foreground)]'}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{t._count?.files || 0}</td>
                  <td className="px-4 py-3 text-right">
                    {t.status !== 'COMPLETED' && (
                      <button onClick={() => handleEdit(t)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
                        <Pencil size={15} />
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
            {tasks.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-[var(--gray-500)]">No tasks found</td></tr>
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
