'use client'

import { useState, useEffect } from 'react'
import { Plus, ArrowDownToLine } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import SaleSubMenu from '@/components/billing/SaleSubMenu'
import PaymentModal from '@/components/billing/PaymentModal'

export default function AdminPaymentInPage() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const toast = useToast()

  async function fetchPayments() {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('direction', 'IN')
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    params.set('page', String(page))
    params.set('limit', '15')
    const res = await fetch(`/api/payments?${params}`)
    if (res.ok) {
      const data = await res.json()
      setPayments(data.payments || [])
      setTotalPages(data.totalPages || 1)
    }
    setLoading(false)
  }

  useEffect(() => { fetchPayments() }, [dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [dateFrom, dateTo])

  const totalAmount = payments.reduce((sum, p) => sum + (p.amount || 0), 0)

  const inputClass = 'rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-2.5 py-1.5 text-xs outline-none focus:border-zinc-900 dark:focus:border-zinc-400'

  if (loading) {
    return (
      <div className="flex gap-4">
        <div className="w-52 flex-shrink-0"><SkeletonCard /></div>
        <div className="flex-1"><SkeletonTable rows={6} cols={5} /></div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Payment In</h1>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus size={16} /> Add Payment
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/admin" />

        <div className="flex-1 space-y-4">
          {/* Summary */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Received</p>
            <p className="text-lg font-bold text-green-700 dark:text-green-400">Rs.{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 ml-auto">
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
              <span className="text-xs text-zinc-400">to</span>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className={inputClass} />
              {(dateFrom || dateTo) && (
                <button onClick={() => { setDateFrom(''); setDateTo('') }} className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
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
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Receipt No</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Party Name</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-500">Payment Type</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-500">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-zinc-400">
                      <ArrowDownToLine size={32} className="mx-auto mb-2" />
                      <p>No payments found</p>
                    </td>
                  </tr>
                ) : (
                  payments.map(p => (
                    <tr key={p.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                        {p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-900 dark:text-zinc-100">{p.receiptNo || '—'}</td>
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{p.client?.clientName || '—'}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          {p.mode}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-green-700 dark:text-green-400">Rs.{(p.amount || 0).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>

      {showModal && (
        <PaymentModal
          direction="IN"
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); fetchPayments() }}
        />
      )}
    </div>
  )
}
