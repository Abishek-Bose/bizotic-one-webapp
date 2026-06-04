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
import ResponsiveTable from '@/components/mobile/ResponsiveTable'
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
  { label: 'Total Amount', accessor: i => i.grandTotal },
  { label: 'Paid Amount', accessor: i => (i.grandTotal || 0) - (i.dueAmount ?? i.grandTotal ?? 0) },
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

  const inputClass = 'rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]'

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
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Sale Invoices</h1>
        <div className="flex items-center gap-3">
          <ExportButton columns={EXPORT_COLUMNS} rows={invoices} filename="my-invoices" title="My Invoices" />
          <Link href="/bdm/billing/new" className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> New Invoice
          </Link>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">

        <div className="flex-1 space-y-4">
          <InvoiceSummaryCard total={totalAmount} received={receivedAmount} balance={balanceAmount} overdue={overdueAmount} />

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-1.5">
              {['', 'DRAFT', 'SENT', 'PAID', 'PARTIALLY_PAID', 'OVERDUE'].map(s => (
                <button key={s} onClick={() => setStatusFilter(s)} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${statusFilter === s ? 'bg-[var(--primary)] text-white' : 'bg-[var(--background)] text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)]'}`}>
                  {s || 'All'}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <DateInput value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
              <span className="text-xs text-[var(--gray-500)]">to</span>
              <DateInput value={dateTo} onChange={e => setDateTo(e.target.value)} className={inputClass} />
            </div>
          </div>

          <ResponsiveTable
            rows={invoices}
            rowKey={inv => inv.id}
            onRowClick={inv => { window.location.href = `/bdm/billing/${inv.id}` }}
            columns={[
              {
                key: 'partyName', label: 'Party Name', primary: true,
                cell: inv => <span className="font-medium text-[var(--foreground)]">{inv.client?.clientName || '—'}</span>,
              },
              {
                key: 'invoiceNumber', label: 'Invoice No', subtitle: true,
                cell: inv => <span className="font-mono text-xs font-medium text-[var(--foreground)]">{inv.invoiceNumber}</span>,
              },
              {
                key: 'invoiceDate', label: 'Date',
                cell: inv => inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—',
                className: 'text-[var(--gray-500)]',
              },
              {
                key: 'paymentMode', label: 'Payment',
                cell: inv => inv.paymentMode || '—',
                className: 'text-[var(--gray-500)] capitalize text-xs',
              },
              {
                key: 'status', label: 'Status',
                cell: inv => <StatusBadge status={inv.status} />,
              },
              {
                key: 'amount', label: 'Total Amount', align: 'right',
                cell: inv => <span className="font-medium text-[var(--foreground)]">₹{(inv.grandTotal || 0).toLocaleString()}</span>,
              },
              {
                key: 'paidAmount', label: 'Paid Amount', align: 'right',
                cell: inv => {
                  const paid = (inv.grandTotal || 0) - (inv.dueAmount ?? inv.grandTotal ?? 0)
                  const overpaid = paid > (inv.grandTotal || 0)
                  return (
                    <div className="flex flex-col items-end">
                      <span className="font-medium text-green-600 dark:text-green-400">
                        ₹{paid.toLocaleString()}
                      </span>
                      {overpaid && (
                        <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                          Overpaid by ₹{(paid - (inv.grandTotal || 0)).toLocaleString()}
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
                    ₹{Math.max(0, inv.dueAmount ?? inv.grandTotal ?? 0).toLocaleString()}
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
