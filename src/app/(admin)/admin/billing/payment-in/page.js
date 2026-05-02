'use client'

import { useState, useEffect } from 'react'
import { Plus, ArrowDownToLine } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import SaleSubMenu from '@/components/billing/SaleSubMenu'
import PaymentModal from '@/components/billing/PaymentModal'
import DateInput from '@/components/DateInput'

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

  const inputClass = 'rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]'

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
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Payment In</h1>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 btn btn-primary"
        >
          <Plus size={16} /> Add Payment
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/admin" />

        <div className="flex-1 space-y-4">
          {/* Summary */}
          <div className="card p-4">
            <p className="text-sm text-[var(--gray-500)]">Total Received</p>
            <p className="text-lg font-bold text-green-700 dark:text-green-400">₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 ml-auto">
              <DateInput value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
              <span className="text-xs text-[var(--gray-500)]">to</span>
              <DateInput value={dateTo} onChange={e => setDateTo(e.target.value)} className={inputClass} />
              {(dateFrom || dateTo) && (
                <button onClick={() => { setDateFrom(''); setDateTo('') }} className="rounded-lg bg-[var(--background)] px-2 py-1.5 text-xs font-medium text-[var(--gray-500)]">
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto card">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Date</th>
                  <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Receipt No</th>
                  <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Party Name</th>
                  <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Payment Type</th>
                  <th className="px-4 py-3 text-right font-medium text-[var(--gray-500)]">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-[var(--gray-500)]">
                      <ArrowDownToLine size={32} className="mx-auto mb-2" />
                      <p>No payments found</p>
                    </td>
                  </tr>
                ) : (
                  payments.map(p => (
                    <tr key={p.id} className="table-row hover:bg-[var(--primary-light)]/30">
                      <td className="px-4 py-3 text-[var(--gray-500)]">
                        {p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--foreground)]">{p.receiptNo || '—'}</td>
                      <td className="px-4 py-3 font-medium text-[var(--foreground)]">{p.client?.clientName || '—'}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-[var(--background)] px-2 py-0.5 text-xs font-medium text-[var(--gray-500)]">
                          {p.mode}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-green-700 dark:text-green-400">₹{(p.amount || 0).toLocaleString()}</td>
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
