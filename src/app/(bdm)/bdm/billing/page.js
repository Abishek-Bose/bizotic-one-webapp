'use client'

import { useState, useEffect } from 'react'
import { Plus, FileText } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import SaleSubMenu from '@/components/billing/SaleSubMenu'
import StatusBadge from '@/components/billing/StatusBadge'
import InvoiceSummaryCard from '@/components/billing/InvoiceSummaryCard'
import Link from 'next/link'

const DOC_TYPE_LABELS = {
  SALE_INVOICE: 'Sale Invoice', ESTIMATE: 'Estimate', PROFORMA: 'Proforma',
  CREDIT_NOTE: 'Credit Note', DELIVERY_CHALLAN: 'Delivery Challan', SALE_ORDER: 'Sale Order',
}

const EXPORT_COLUMNS = [
  { label: 'Date', accessor: i => i.invoiceDate ? new Date(i.invoiceDate).toLocaleDateString('en-IN') : '' },
  { label: 'Invoice No', accessor: i => i.invoiceNumber },
  { label: 'Party Name', accessor: i => i.client?.clientName || '' },
  { label: 'Type', accessor: i => DOC_TYPE_LABELS[i.documentType] || i.documentType },
  { label: 'Status', accessor: i => i.status },
  { label: 'Amount', accessor: i => i.grandTotal },
  { label: 'Due Amount', accessor: i => i.dueAmount ?? i.grandTotal },
]

export default function BdmBillingPage() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchInvoices() {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('documentType', 'SALE_INVOICE')
    if (statusFilter) params.set('status', statusFilter)
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    params.set('page', String(page))
    params.set('limit', '15')
    const res = await fetch(`/api/invoices?${params}`)
    if (res.ok) {
      const data = await res.json()
      setInvoices(data.invoices || [])
      setTotalPages(data.totalPages || 1)
    }
    setLoading(false)
  }

  useEffect(() => { fetchInvoices() }, [statusFilter, dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [statusFilter, dateFrom, dateTo])

  const totalAmount = invoices.reduce((sum, i) => sum + (i.grandTotal || 0), 0)
  const receivedAmount = invoices.reduce((sum, i) => sum + (i.paidAmount || 0), 0)
  const balanceAmount = invoices.reduce((sum, i) => sum + (i.dueAmount ?? i.grandTotal ?? 0), 0)
  const overdueAmount = invoices.reduce((sum, i) => {
    const due = i.dueAmount ?? i.grandTotal ?? 0
    if (due <= 0) return sum
    const invoiceDate = new Date(i.invoiceDate)
    const daysSince = Math.floor((Date.now() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24))
    return daysSince > 15 ? sum + due : sum
  }, 0)

  const inputClass = 'rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-2.5 py-1.5 text-xs outline-none focus:border-zinc-900 dark:focus:border-zinc-400'

  if (loading) {
    return (
      <div className="flex gap-4">
        <div className="w-52 flex-shrink-0"><SkeletonCard /></div>
        <div className="flex-1 space-y-4"><SkeletonCard /><SkeletonTable rows={6} cols={6} /></div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Sale Invoices</h1>
        <div className="flex items-center gap-3">
          <ExportButton columns={EXPORT_COLUMNS} rows={invoices} filename="my-invoices" title="My Invoices" />
          <Link href="/bdm/billing/new" className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200">
            <Plus size={16} /> New Invoice
          </Link>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/bdm" />

        <div className="flex-1 space-y-4">
          <InvoiceSummaryCard total={totalAmount} received={receivedAmount} balance={balanceAmount} overdue={overdueAmount} />

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-1.5">
              {['', 'DRAFT', 'SENT', 'PAID', 'PARTIALLY_PAID', 'OVERDUE'].map(s => (
                <button key={s} onClick={() => setStatusFilter(s)} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${statusFilter === s ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                  {s || 'All'}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
              <span className="text-xs text-zinc-400">to</span>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Date</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Invoice No</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Party Name</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Payment</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500">Amount</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500">Due Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-zinc-400"><FileText size={32} className="mx-auto mb-2" /><p>No invoices found</p></td></tr>
                ) : invoices.map(inv => (
                  <tr key={inv.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 cursor-pointer transition-colors" onClick={() => window.location.href = `/bdm/billing/${inv.id}`}>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{inv.client?.clientName || '—'}</td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 capitalize text-xs">{inv.paymentMode || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                    <td className="px-4 py-3 text-right font-medium text-zinc-900 dark:text-zinc-100">Rs.{(inv.grandTotal || 0).toLocaleString()}</td>
                    <td className={`px-4 py-3 text-right font-medium ${(inv.dueAmount ?? inv.grandTotal) > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>Rs.{(inv.dueAmount ?? inv.grandTotal ?? 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>
    </div>
  )
}
