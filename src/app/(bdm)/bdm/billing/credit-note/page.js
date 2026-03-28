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
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Sale Return / Credit Note</h1>
        <Link href="/bdm/billing/new?type=CREDIT_NOTE" className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"><Plus size={16} /> New Credit Note</Link>
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/bdm" />
        <div className="flex-1 space-y-4">
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                <th className="px-4 py-3 text-left font-medium text-zinc-500">Date</th><th className="px-4 py-3 text-left font-medium text-zinc-500">Credit Note No</th><th className="px-4 py-3 text-left font-medium text-zinc-500">Party</th><th className="px-4 py-3 text-left font-medium text-zinc-500">Status</th><th className="px-4 py-3 text-right font-medium text-zinc-500">Amount</th>
              </tr></thead>
              <tbody>
                {invoices.length === 0 ? <tr><td colSpan={5} className="px-4 py-12 text-center text-zinc-400"><RotateCcw size={32} className="mx-auto mb-2" /><p>No credit notes</p></td></tr> : invoices.map(inv => (
                  <tr key={inv.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 cursor-pointer" onClick={() => window.location.href = `/bdm/billing/${inv.id}`}>
                    <td className="px-4 py-3 text-zinc-600">{new Date(inv.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-900 dark:text-zinc-100">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{inv.client?.clientName || '—'}</td>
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
