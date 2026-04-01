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
  SALE_INVOICE: 'Sale Invoice',
  ESTIMATE: 'Estimate',
  PROFORMA: 'Proforma',
  CREDIT_NOTE: 'Credit Note',
  DELIVERY_CHALLAN: 'Delivery Challan',
  SALE_ORDER: 'Sale Order',
}

const EXPORT_COLUMNS = [
  { label: 'Date', accessor: i => i.invoiceDate ? new Date(i.invoiceDate).toLocaleDateString('en-IN') : '' },
  { label: 'Invoice No', accessor: i => i.invoiceNumber },
  { label: 'Party Name', accessor: i => i.client?.clientName || '' },
  { label: 'Type', accessor: i => DOC_TYPE_LABELS[i.documentType] || i.documentType },
  { label: 'Payment Mode', accessor: i => i.paymentMode },
  { label: 'Status', accessor: i => i.status },
  { label: 'Amount', accessor: i => i.grandTotal },
  { label: 'Due Amount', accessor: i => i.dueAmount ?? i.grandTotal },
]

export default function AdminBillingPage() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [docTypeFilter, setDocTypeFilter] = useState('SALE_INVOICE')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  // Also fetch old billing data for backward compat
  const [oldInvoices, setOldInvoices] = useState([])

  async function fetchNewInvoices() {
    const params = new URLSearchParams()
    if (statusFilter) params.set('status', statusFilter)
    if (docTypeFilter) params.set('documentType', docTypeFilter)
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    params.set('page', String(page))
    params.set('limit', '15')
    const res = await fetch(`/api/invoices?${params}`)
    if (res.ok) {
      const data = await res.json()
      setInvoices(data.invoices || [])
      setTotalPages(data.totalPages || 1)
    } else {
      // Fallback: endpoint may not exist yet, use empty
      setInvoices([])
      setTotalPages(1)
    }
  }

  async function fetchOldInvoices() {
    const params = new URLSearchParams()
    if (statusFilter === 'PAID') params.set('paymentStatus', 'PAID')
    if (statusFilter === 'SENT') params.set('paymentStatus', 'PENDING')
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    params.set('page', String(page))
    params.set('limit', '15')
    const res = await fetch(`/api/billing?${params}`)
    const data = await res.json()
    setOldInvoices(data.invoices || [])
    if (invoices.length === 0) {
      setTotalPages(data.totalPages || 1)
    }
  }

  async function fetchAll() {
    setLoading(true)
    await Promise.all([fetchNewInvoices(), fetchOldInvoices()])
    setLoading(false)
  }

  useEffect(() => { fetchAll() }, [statusFilter, docTypeFilter, dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [statusFilter, docTypeFilter, dateFrom, dateTo])

  // Merge both invoice types for display
  const allInvoices = [
    ...invoices.map(inv => ({
      id: inv.id,
      date: inv.invoiceDate,
      number: inv.invoiceNumber,
      partyName: inv.client?.clientName || '—',
      type: DOC_TYPE_LABELS[inv.documentType] || inv.documentType,
      paymentMode: inv.paymentMode || '—',
      amount: inv.grandTotal || 0,
      dueAmount: inv.dueAmount ?? inv.grandTotal ?? 0,
      status: inv.status,
      isNew: true,
    })),
    // Only show old invoices if not filtering by doc type or status not in new system
    ...(docTypeFilter === 'SALE_INVOICE' ? oldInvoices.map(inv => ({
      id: inv.id,
      date: inv.invoiceDate || inv.createdAt,
      number: inv.id.slice(-6).toUpperCase(),
      partyName: inv.client?.clientName || '—',
      type: 'Billing',
      paymentMode: '—',
      amount: inv.amount || 0,
      dueAmount: inv.paymentStatus === 'PAID' ? 0 : (inv.amount || 0),
      status: inv.paymentStatus === 'PAID' ? 'PAID' : 'SENT',
      isNew: false,
    })) : []),
  ]

  // Sort by date descending
  allInvoices.sort((a, b) => new Date(b.date) - new Date(a.date))

  // Calculate summary from all data
  const totalAmount = allInvoices.reduce((sum, i) => sum + i.amount, 0)
  const paidAmount = allInvoices.reduce((sum, i) => sum + (i.amount - i.dueAmount), 0)
  const balanceAmount = allInvoices.reduce((sum, i) => sum + i.dueAmount, 0)
  // Overdue: invoices with due > 0 and older than 15 days from invoice date
  const overdueAmount = allInvoices.reduce((sum, i) => {
    if (i.dueAmount <= 0) return sum
    const invoiceDate = new Date(i.date)
    const daysSince = Math.floor((Date.now() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24))
    return daysSince > 15 ? sum + i.dueAmount : sum
  }, 0)

  const inputClass = 'rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-2.5 py-1.5 text-xs outline-none focus:border-zinc-900 dark:focus:border-zinc-400'

  if (loading) {
    return (
      <div className="flex gap-4">
        <div className="w-52 flex-shrink-0"><SkeletonCard /></div>
        <div className="flex-1 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <SkeletonTable rows={6} cols={6} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Sale Invoices</h1>
        <div className="flex items-center gap-3">
          <ExportButton columns={EXPORT_COLUMNS} rows={invoices} filename="sale-invoices" title="Sale Invoices Report" />
          <Link
            href="/admin/billing/new"
            className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Plus size={16} /> New Invoice
          </Link>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Sale Sub Menu */}
        <SaleSubMenu basePrefix="/admin" />

        {/* Main Content */}
        <div className="flex-1 space-y-4">
          {/* Summary Cards */}
          <InvoiceSummaryCard total={totalAmount} received={paidAmount} balance={balanceAmount} overdue={overdueAmount} />

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={docTypeFilter}
              onChange={e => setDocTypeFilter(e.target.value)}
              className={inputClass}
            >
              <option value="">All Types</option>
              <option value="SALE_INVOICE">Sale Invoice</option>
              <option value="ESTIMATE">Estimate</option>
              <option value="PROFORMA">Proforma</option>
              <option value="CREDIT_NOTE">Credit Note</option>
            </select>

            <div className="flex gap-1.5">
              {['', 'DRAFT', 'SENT', 'PAID', 'PARTIALLY_PAID', 'OVERDUE'].map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === s
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'
                  }`}
                >
                  {s || 'All'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
              <span className="text-xs text-zinc-400">to</span>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className={inputClass} />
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
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Date</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Invoice No</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Party Name</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Type</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Payment</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Amount</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Due Amount</th>
                </tr>
              </thead>
              <tbody>
                {allInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-zinc-400 dark:text-zinc-500">
                      <FileText size={32} className="mx-auto mb-2" />
                      <p>No invoices found</p>
                    </td>
                  </tr>
                ) : (
                  allInvoices.map(inv => (
                    <tr
                      key={inv.id}
                      className="border-b border-zinc-100 dark:border-zinc-800 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 cursor-pointer transition-colors"
                      onClick={() => {
                        if (inv.isNew) window.location.href = `/admin/billing/${inv.id}`
                      }}
                    >
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                        {inv.date ? new Date(inv.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">{inv.number}</td>
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{inv.partyName}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          {inv.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 capitalize text-xs">{inv.paymentMode}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-zinc-900 dark:text-zinc-100">₹{inv.amount.toLocaleString()}</td>
                      <td className={`px-4 py-3 text-right font-medium ${inv.dueAmount > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>₹{inv.dueAmount.toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>
    </div>
  )
}
