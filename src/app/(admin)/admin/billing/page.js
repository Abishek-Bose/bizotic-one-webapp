'use client'

import { useState, useEffect } from 'react'
import { Plus, FileText } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import StatusBadge from '@/components/billing/StatusBadge'
import InvoiceSummaryCard from '@/components/billing/InvoiceSummaryCard'
import DateInput from '@/components/DateInput'
import Link from 'next/link'
import ResponsiveTable from '@/components/mobile/ResponsiveTable'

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
  { label: 'Total Amount', accessor: i => i.grandTotal },
  { label: 'Paid Amount', accessor: i => (i.grandTotal || 0) - (i.dueAmount ?? i.grandTotal ?? 0) },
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
      paidAmount: (inv.grandTotal || 0) - (inv.dueAmount ?? inv.grandTotal ?? 0),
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
      paidAmount: inv.paymentStatus === 'PAID' ? (inv.amount || 0) : 0,
      status: inv.paymentStatus === 'PAID' ? 'PAID' : 'SENT',
      isNew: false,
    })) : []),
  ]

  // Sort by date descending
  allInvoices.sort((a, b) => new Date(b.date) - new Date(a.date))

  // Calculate summary — exclude cancelled invoices so totals reflect real liability
  const liveInvoices = allInvoices.filter(i => i.status !== 'CANCELLED')
  const totalAmount = liveInvoices.reduce((sum, i) => sum + i.amount, 0)
  const paidAmount = liveInvoices.reduce((sum, i) => sum + (i.amount - i.dueAmount), 0)
  const balanceAmount = liveInvoices.reduce((sum, i) => sum + i.dueAmount, 0)
  // Overdue: invoices with due > 0 and older than 15 days from invoice date
  const overdueAmount = liveInvoices.reduce((sum, i) => {
    if (i.dueAmount <= 0) return sum
    const invoiceDate = new Date(i.date)
    const daysSince = Math.floor((Date.now() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24))
    return daysSince > 15 ? sum + i.dueAmount : sum
  }, 0)

  const inputClass = 'rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]'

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
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Sale Invoices</h1>
        <div className="flex items-center gap-3">
          <ExportButton columns={EXPORT_COLUMNS} rows={invoices} filename="sale-invoices" title="Sale Invoices Report" />
          <Link
            href="/admin/billing/new"
            className="flex items-center gap-2 btn btn-primary"
          >
            <Plus size={16} /> New Invoice
          </Link>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Sale Sub Menu */}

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
                      ? 'bg-[var(--primary)] text-white'
                      : 'bg-[var(--card-bg)] text-[var(--menu-text)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] border border-[var(--card-border)]'
                  }`}
                >
                  {s || 'All'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <DateInput value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
              <span className="text-xs text-[var(--gray-500)]">to</span>
              <DateInput value={dateTo} onChange={e => setDateTo(e.target.value)} className={inputClass} />
              {(dateFrom || dateTo) && (
                <button
                  onClick={() => { setDateFrom(''); setDateTo('') }}
                  className="rounded-lg bg-[var(--background)] px-2 py-1.5 text-xs font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Invoices — table on md+, mobile cards below */}
          <ResponsiveTable
            rows={allInvoices}
            rowKey={inv => inv.id}
            onRowClick={inv => { if (inv.isNew) window.location.href = `/admin/billing/${inv.id}` }}
            columns={[
              {
                key: 'partyName', label: 'Party Name', primary: true,
                cell: inv => <span className="font-medium text-[var(--foreground)]">{inv.partyName}</span>,
              },
              {
                key: 'number', label: 'Invoice No', subtitle: true,
                cell: inv => <span className="font-mono text-xs font-medium text-[var(--foreground)]">{inv.number}</span>,
              },
              {
                key: 'date', label: 'Date',
                cell: inv => inv.date ? new Date(inv.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—',
                className: 'text-[var(--gray-500)]',
              },
              {
                key: 'type', label: 'Type',
                cell: inv => (
                  <span className="rounded bg-[var(--background)] px-2 py-0.5 text-xs font-medium text-[var(--gray-500)]">
                    {inv.type}
                  </span>
                ),
              },
              {
                key: 'paymentMode', label: 'Payment',
                cell: inv => inv.paymentMode,
                className: 'text-[var(--gray-500)] capitalize text-xs',
              },
              {
                key: 'status', label: 'Status',
                cell: inv => <StatusBadge status={inv.status} />,
              },
              {
                key: 'amount', label: 'Total Amount', align: 'right',
                cell: inv => <span className="font-medium text-[var(--foreground)]">₹{inv.amount.toLocaleString()}</span>,
              },
              {
                key: 'paidAmount', label: 'Paid Amount', align: 'right',
                cell: inv => {
                  const overpaid = (inv.paidAmount || 0) > inv.amount
                  return (
                    <div className="flex flex-col items-end">
                      <span className="font-medium text-green-600 dark:text-green-400">
                        ₹{(inv.paidAmount || 0).toLocaleString()}
                      </span>
                      {overpaid && (
                        <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                          Overpaid by ₹{((inv.paidAmount || 0) - inv.amount).toLocaleString()}
                        </span>
                      )}
                    </div>
                  )
                },
              },
              {
                key: 'dueAmount', label: 'Due Amount', align: 'right',
                cell: inv => (
                  <span className="font-medium text-red-600 dark:text-red-400">
                    ₹{Math.max(0, inv.dueAmount).toLocaleString()}
                  </span>
                ),
              },
            ]}
            emptyState={(
              <div className="card px-4 py-12 text-center text-[var(--gray-500)]">
                <FileText size={32} className="mx-auto mb-2" />
                <p>No invoices found</p>
              </div>
            )}
          />

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>
    </div>
  )
}
