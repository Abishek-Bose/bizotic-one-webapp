'use client'

import { useState, useEffect } from 'react'
import { Plus, ArrowUpFromLine } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import SaleSubMenu from '@/components/billing/SaleSubMenu'
import PaymentModal from '@/components/billing/PaymentModal'

export default function BdmPaymentOutPage() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const toast = useToast()

  async function fetchPayments() {
    setLoading(true)
    const res = await fetch(`/api/payments?direction=OUT&page=${page}&limit=15`)
    if (res.ok) { const data = await res.json(); setPayments(data.payments || []); setTotalPages(data.totalPages || 1) }
    setLoading(false)
  }

  useEffect(() => { fetchPayments() }, [page])

  if (loading) return <div className="flex gap-4"><div className="w-52"><SkeletonCard /></div><div className="flex-1"><SkeletonTable rows={6} cols={5} /></div></div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Payment Out</h1>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-lg bg-[var(--foreground)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--card-bg)] dark:bg-[var(--background)] dark:text-[var(--foreground)]"><Plus size={16} /> Add Payment</button>
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/bdm" />
        <div className="flex-1 space-y-4">
          <div className="overflow-x-auto card">
            <table className="w-full text-sm">
              <thead><tr className="table-header">
                <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Date</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Receipt No</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Party</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Type</th><th className="px-4 py-3 text-right font-medium text-[var(--gray-500)]">Amount</th>
              </tr></thead>
              <tbody>
                {payments.length === 0 ? <tr><td colSpan={5} className="px-4 py-12 text-center text-[var(--gray-500)]"><ArrowUpFromLine size={32} className="mx-auto mb-2" /><p>No payments</p></td></tr> : payments.map(p => (
                  <tr key={p.id} className="table-row hover:bg-[var(--primary-light)]/30">
                    <td className="px-4 py-3 text-[var(--gray-500)]">{new Date(p.paidAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.receiptNo || '—'}</td>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{p.client?.clientName || '—'}</td>
                    <td className="px-4 py-3"><span className="rounded bg-[var(--background)] px-2 py-0.5 text-xs text-[var(--gray-500)]">{p.mode}</span></td>
                    <td className="px-4 py-3 text-right font-medium text-red-600 dark:text-red-400">Rs.{(p.amount || 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>
      {showModal && <PaymentModal direction="OUT" onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); fetchPayments() }} />}
    </div>
  )
}
