'use client'

import { useState, useEffect } from 'react'
import { Check } from 'lucide-react'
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
  { label: 'Billing Status', accessor: i => i.billingStatus },
  { label: 'Payment Status', accessor: i => i.paymentStatus },
]

export default function AdminBillingPage() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchInvoices() {
    const params = new URLSearchParams()
    if (filter) params.set('paymentStatus', filter)
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    params.set('page', String(page))
    params.set('limit', '10')
    const res = await fetch(`/api/billing?${params}`)
    const data = await res.json()
    setInvoices(data.invoices || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  useEffect(() => { fetchInvoices() }, [filter, dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [filter, dateFrom, dateTo])

  async function markAsPaid(id) {
    if (!confirm('Mark this invoice as PAID?')) return
    const res = await fetch(`/api/billing/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentStatus: 'PAID' }),
    })
    if (res.ok) {
      toast.success('Invoice marked as paid')
      fetchInvoices()
    } else {
      const data = await res.json()
      toast.error(data.error || 'Failed to update invoice')
    }
  }

  const totalAmount = invoices.reduce((sum, i) => sum + i.amount, 0)
  const paidAmount = invoices.filter(i => i.paymentStatus === 'PAID').reduce((sum, i) => sum + i.amount, 0)
  const pendingAmount = invoices.filter(i => i.paymentStatus === 'PENDING').reduce((sum, i) => sum + i.amount, 0)

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-24 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonTable rows={5} cols={7} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Billing</h1>
        <ExportButton columns={EXPORT_COLUMNS} rows={invoices} filename="billing" title="Billing Report" />
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Invoiced</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">₹{totalAmount.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Paid</p>
          <p className="text-lg font-bold text-green-700 dark:text-green-400">₹{paidAmount.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Pending</p>
          <p className="text-lg font-bold text-orange-600 dark:text-orange-400">₹{pendingAmount.toLocaleString()}</p>
        </div>
      </div>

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
              className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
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
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Billing Status</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Payment</th>
              <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map(inv => (
              <tr key={inv.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <td className="px-4 py-3">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{inv.client?.clientName}</span>
                  <span className="ml-1.5 rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-xs font-mono text-zinc-500 dark:text-zinc-400">{inv.client?.clientShortCode}</span>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{inv.task?.category} — {inv.task?.description?.substring(0, 40)}</td>
                <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">₹{inv.amount.toLocaleString()}</td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString() : '—'}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${inv.billingStatus === 'INVOICED' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-300' : 'bg-orange-50 text-orange-700 dark:bg-orange-900 dark:text-orange-300'}`}>
                    {inv.billingStatus}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${inv.paymentStatus === 'PAID' ? 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-orange-50 text-orange-700 dark:bg-orange-900 dark:text-orange-300'}`}>
                    {inv.paymentStatus}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {inv.paymentStatus === 'PENDING' && (
                    <button
                      onClick={() => markAsPaid(inv.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-green-50 dark:bg-green-900 px-3 py-1.5 text-xs font-medium text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-800"
                    >
                      <Check size={14} /> Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No invoices found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
