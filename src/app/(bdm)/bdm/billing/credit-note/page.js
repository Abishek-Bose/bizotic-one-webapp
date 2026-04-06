'use client'

import { useState, useEffect } from 'react'
import { Plus, RotateCcw } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import Pagination from '@/components/Pagination'
import SaleSubMenu from '@/components/billing/SaleSubMenu'
import StatusBadge from '@/components/billing/StatusBadge'
import Link from 'next/link'

export default function BdmCreditNotePage() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  async function fetch_() {
    setLoading(true)
    const res = await fetch(`/api/invoices?documentType=CREDIT_NOTE&page=${page}&limit=15`)
    if (res.ok) { const d = await res.json(); setInvoices(d.invoices || []); setTotalPages(d.totalPages || 1) }
    setLoading(false)
  }

  useEffect(() => { fetch_() }, [page])

  if (loading) return <div className="flex gap-4"><div className="w-52"><SkeletonCard /></div><div className="flex-1"><SkeletonTable rows={5} cols={4} /></div></div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Sale Return / Credit Note</h1>
        <Link href="/bdm/billing/new?type=CREDIT_NOTE" className="flex items-center gap-2 rounded-lg bg-[var(--foreground)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--card-bg)] dark:bg-[var(--background)] dark:text-[var(--foreground)]"><Plus size={16} /> New Credit Note</Link>
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/bdm" />
        <div className="flex-1 space-y-4">
          <div className="overflow-x-auto card">
            <table className="w-full text-sm">
              <thead><tr className="table-header">
                <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Date</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Credit Note No</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Party</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Status</th><th className="px-4 py-3 text-right font-medium text-[var(--gray-500)]">Amount</th>
              </tr></thead>
              <tbody>
                {invoices.length === 0 ? <tr><td colSpan={5} className="px-4 py-12 text-center text-[var(--gray-500)]"><RotateCcw size={32} className="mx-auto mb-2" /><p>No credit notes</p></td></tr> : invoices.map(inv => (
                  <tr key={inv.id} className="table-row hover:bg-[var(--primary-light)]/30 cursor-pointer" onClick={() => window.location.href = `/bdm/billing/${inv.id}`}>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{new Date(inv.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--foreground)]">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{inv.client?.clientName || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                    <td className="px-4 py-3 text-right font-medium">Rs.{(inv.grandTotal || 0).toLocaleString()}</td>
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
