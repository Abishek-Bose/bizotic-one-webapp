'use client'

import { useState, useEffect } from 'react'
import { Plus, FileClock, ArrowUpRight } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import SaleSubMenu from '@/components/billing/SaleSubMenu'
import StatusBadge from '@/components/billing/StatusBadge'
import InvoiceSummaryCard from '@/components/billing/InvoiceSummaryCard'
import Link from 'next/link'

export default function AdminProformaPage() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchProforma() {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('documentType', 'PROFORMA')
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

  useEffect(() => { fetchProforma() }, [dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [dateFrom, dateTo])

  async function convertToInvoice(id) {
    if (!confirm('Convert this proforma to a Sale Invoice?')) return
    const res = await fetch(`/api/invoices/${id}/convert`, { method: 'POST' })
    if (res.ok) {
      const data = await res.json()
      toast.success('Converted to Sale Invoice')
      window.location.href = `/admin/billing/${data.invoice.id}`
    } else {
      const data = await res.json()
      toast.error(data.error || 'Conversion failed')
    }
  }

  const totalAmount = invoices.reduce((sum, i) => sum + (i.grandTotal || 0), 0)
  const convertedAmount = invoices.filter(i => i.status === 'PAID' || i.status === 'SENT').reduce((sum, i) => sum + (i.grandTotal || 0), 0)
  const openAmount = totalAmount - convertedAmount

  const inputClass = 'rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-2.5 py-1.5 text-xs outline-none focus:border-zinc-900 dark:focus:border-zinc-400'

  if (loading) {
    return (
      <div className="flex gap-4">
        <div className="w-52 flex-shrink-0"><SkeletonCard /></div>
        <div className="flex-1 space-y-4">
          <SkeletonCard />
          <SkeletonTable rows={5} cols={5} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Proforma Invoice</h1>
        <Link
          href="/admin/billing/new?type=PROFORMA"
          className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus size={16} /> New Proforma
        </Link>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/admin" />

        <div className="flex-1 space-y-4">
          <InvoiceSummaryCard total={totalAmount} received={convertedAmount} balance={openAmount} label="Proforma Invoices" />

          {/* Filters */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 ml-auto">
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
              <span className="text-xs text-zinc-400">to</span>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className={inputClass} />
              {(dateFrom || dateTo) && (
                <button onClick={() => { setDateFrom(''); setDateTo('') }} className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700">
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
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Date</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Proforma No</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Party Name</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500">Amount</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-zinc-400">
                      <FileClock size={32} className="mx-auto mb-2" />
                      <p>No proforma invoices found</p>
                    </td>
                  </tr>
                ) : (
                  invoices.map(inv => (
                    <tr
                      key={inv.id}
                      className="border-b border-zinc-100 dark:border-zinc-800 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 cursor-pointer transition-colors"
                      onClick={() => window.location.href = `/admin/billing/${inv.id}`}
                    >
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                        {inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">{inv.invoiceNumber}</td>
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{inv.client?.clientName || '—'}</td>
                      <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                      <td className="px-4 py-3 text-right font-medium text-zinc-900 dark:text-zinc-100">Rs.{(inv.grandTotal || 0).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                        {(inv.status === 'DRAFT' || inv.status === 'SENT') && (
                          <button
                            onClick={() => convertToInvoice(inv.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 dark:bg-blue-900 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-800"
                          >
                            <ArrowUpRight size={14} /> Convert
                          </button>
                        )}
                      </td>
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
