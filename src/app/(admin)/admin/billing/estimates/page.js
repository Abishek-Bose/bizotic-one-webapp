'use client'

import { useState, useEffect } from 'react'
import { Plus, FileCheck, ArrowUpRight } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import SaleSubMenu from '@/components/billing/SaleSubMenu'
import StatusBadge from '@/components/billing/StatusBadge'
import Link from 'next/link'

export default function AdminEstimatesPage() {
  const [estimates, setEstimates] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchEstimates() {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('documentType', 'ESTIMATE')
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    params.set('page', String(page))
    params.set('limit', '15')
    const res = await fetch(`/api/invoices?${params}`)
    if (res.ok) {
      const data = await res.json()
      setEstimates(data.invoices || [])
      setTotalPages(data.totalPages || 1)
    }
    setLoading(false)
  }

  useEffect(() => { fetchEstimates() }, [dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [dateFrom, dateTo])

  async function convertToInvoice(estimateId) {
    if (!confirm('Convert this estimate to a Sale Invoice?')) return
    const res = await fetch(`/api/invoices/${estimateId}/convert`, { method: 'POST' })
    if (res.ok) {
      const data = await res.json()
      toast.success('Converted to Sale Invoice')
      window.location.href = `/admin/billing/${data.invoice.id}`
    } else {
      const data = await res.json()
      toast.error(data.error || 'Conversion failed')
    }
  }

  const totalAmount = estimates.reduce((sum, e) => sum + (e.grandTotal || 0), 0)
  const convertedAmount = estimates.filter(e => e.status === 'PAID' || e.status === 'SENT').reduce((sum, e) => sum + (e.grandTotal || 0), 0)
  const openAmount = totalAmount - convertedAmount

  // Compare with last month (simple approximation)
  const now = new Date()
  const thisMonthEstimates = estimates.filter(e => {
    const d = new Date(e.invoiceDate)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const thisMonthTotal = thisMonthEstimates.reduce((sum, e) => sum + (e.grandTotal || 0), 0)

  const inputClass = 'rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-2.5 py-1.5 text-xs outline-none focus:border-zinc-900 dark:focus:border-zinc-400'

  if (loading) {
    return (
      <div className="flex gap-4">
        <div className="w-52 flex-shrink-0"><SkeletonCard /></div>
        <div className="flex-1 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <SkeletonTable rows={5} cols={5} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Estimate / Quotation</h1>
        <Link
          href="/admin/billing/new?type=ESTIMATE"
          className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus size={16} /> New Estimate
        </Link>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/admin" />

        <div className="flex-1 space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Quotations</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">₹{totalAmount.toLocaleString()}</p>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
                This month: ₹{thisMonthTotal.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Converted</p>
              <p className="text-lg font-bold text-green-700 dark:text-green-400">₹{convertedAmount.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Open</p>
              <p className="text-lg font-bold text-orange-600 dark:text-orange-400">₹{openAmount.toLocaleString()}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3">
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
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Reference No</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Party Name</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Amount</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {estimates.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-zinc-400 dark:text-zinc-500">
                      <FileCheck size={32} className="mx-auto mb-2" />
                      <p>No estimates found</p>
                    </td>
                  </tr>
                ) : (
                  estimates.map(est => (
                    <tr
                      key={est.id}
                      className="border-b border-zinc-100 dark:border-zinc-800 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 cursor-pointer transition-colors"
                      onClick={() => window.location.href = `/admin/billing/${est.id}`}
                    >
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                        {est.invoiceDate ? new Date(est.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">{est.invoiceNumber}</td>
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{est.client?.clientName || '—'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={est.status} />
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-zinc-900 dark:text-zinc-100">₹{(est.grandTotal || 0).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                        {est.status === 'DRAFT' || est.status === 'SENT' ? (
                          <button
                            onClick={() => convertToInvoice(est.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 dark:bg-blue-900 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-800"
                          >
                            <ArrowUpRight size={14} /> Convert
                          </button>
                        ) : null}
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
