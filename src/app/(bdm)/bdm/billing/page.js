'use client'

import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const EXPORT_COLUMNS = [
  { label: 'Client', accessor: i => i.client?.clientName || '' },
  { label: 'Code', accessor: i => i.client?.clientShortCode || '' },
  { label: 'Task', accessor: i => i.task?.category || '' },
  { label: 'Amount', accessor: i => i.amount },
  { label: 'Invoice Date', accessor: i => i.invoiceDate ? new Date(i.invoiceDate).toLocaleDateString() : '' },
  { label: 'Payment Status', accessor: i => i.paymentStatus },
]

export default function BdmBillingPage() {
  const [invoices, setInvoices] = useState([])
  const [completedTasks, setCompletedTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ taskId: '', amount: '' })
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchData() {
    const params = new URLSearchParams()
    if (filter) params.set('paymentStatus', filter)
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    params.set('page', String(page))
    params.set('limit', '10')
    const [billingRes, tasksRes] = await Promise.all([
      fetch(`/api/billing?${params}`),
      fetch('/api/tasks?status=COMPLETED'),
    ])
    const billingData = await billingRes.json()
    const tasksData = await tasksRes.json()

    setInvoices(billingData.invoices || [])
    setTotalPages(billingData.totalPages || 1)

    // Filter out tasks that already have invoices
    const invoicedTaskIds = new Set((billingData.invoices || []).map(i => i.taskId))
    const uninvoiced = (tasksData.tasks || []).filter(t => !invoicedTaskIds.has(t.id))
    setCompletedTasks(uninvoiced)

    setLoading(false)
  }

  useEffect(() => { fetchData() }, [filter, dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [filter, dateFrom, dateTo])

  function resetForm() {
    setForm({ taskId: '', amount: '' })
    setShowForm(false)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const res = await fetch('/api/billing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId: form.taskId, amount: parseFloat(form.amount) }),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error)
      return
    }

    toast.success('Invoice created successfully')
    resetForm()
    fetchData()
  }

  const totalInvoiced = invoices.reduce((sum, i) => sum + i.amount, 0)
  const paidAmount = invoices.filter(i => i.paymentStatus === 'PAID').reduce((sum, i) => sum + i.amount, 0)
  const pendingAmount = invoices.filter(i => i.paymentStatus === 'PENDING').reduce((sum, i) => sum + i.amount, 0)

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-24 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonTable rows={4} cols={5} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Billing</h1>
        <div className="flex items-center gap-3">
        <ExportButton columns={EXPORT_COLUMNS} rows={invoices} filename="my-billing" title="Billing Report" />
        {completedTasks.length > 0 && (
          <button
            onClick={() => { resetForm(); setShowForm(true) }}
            className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Plus size={16} /> Create Invoice
          </button>
        )}
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Invoiced</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">₹{totalInvoiced.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Paid</p>
          <p className="text-lg font-bold text-green-700">₹{paidAmount.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Pending</p>
          <p className="text-lg font-bold text-orange-600">₹{pendingAmount.toLocaleString()}</p>
        </div>
      </div>

      {/* Uninvoiced tasks alert */}
      {completedTasks.length > 0 && !showForm && (
        <div className="rounded-lg border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900 px-4 py-3 text-sm text-orange-700 dark:text-orange-300">
          {completedTasks.length} completed task(s) without invoice — click "Create Invoice" to bill them.
        </div>
      )}

      {/* Create Invoice Form */}
      {showForm && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h2 className="mb-4 text-sm font-bold text-zinc-900 dark:text-zinc-100">Create Invoice</h2>
          {error && <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <select
              required
              value={form.taskId}
              onChange={e => setForm({ ...form, taskId: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            >
              <option value="">Select Completed Task</option>
              {completedTasks.map(t => (
                <option key={t.id} value={t.id}>
                  {t.client?.clientShortCode} — {t.category}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Amount (₹)"
              required
              min="1"
              step="0.01"
              value={form.amount}
              onChange={e => setForm({ ...form, amount: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 placeholder-zinc-400 dark:placeholder-zinc-500"
            />
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200">
                Create Invoice
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex gap-2">
          {['', 'PENDING', 'PAID'].map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === s ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'}`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">From</span>
          <input
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-2 py-1.5 text-xs outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
          />
          <span className="text-xs text-zinc-500 dark:text-zinc-400">To</span>
          <input
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-2 py-1.5 text-xs outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
          />
          {(dateFrom || dateTo) && (
            <button
              onClick={() => { setDateFrom(''); setDateTo('') }}
              className="rounded-lg bg-zinc-100 px-2 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Client</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Task</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Amount</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Invoice Date</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Payment Status</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map(inv => (
              <tr key={inv.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <td className="px-4 py-3">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{inv.client?.clientName}</span>
                  <span className="ml-1.5 rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-xs font-mono text-zinc-500 dark:text-zinc-400">{inv.client?.clientShortCode}</span>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{inv.task?.category}</td>
                <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">₹{inv.amount.toLocaleString()}</td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString() : '—'}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${inv.paymentStatus === 'PAID' ? 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-orange-50 text-orange-700 dark:bg-orange-900 dark:text-orange-300'}`}>
                    {inv.paymentStatus}
                  </span>
                </td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No invoices yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
