'use client'

import { useState, useEffect } from 'react'
import { Plus, FileCheck, ArrowUpRight } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import SaleSubMenu from '@/components/billing/SaleSubMenu'
import StatusBadge from '@/components/billing/StatusBadge'
import DateInput from '@/components/DateInput'
import Link from 'next/link'

export default function BdmEstimatesPage() {
  const [estimates, setEstimates] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchEstimates() {
    setLoading(true)
    const params = new URLSearchParams({ documentType: 'ESTIMATE', page: String(page), limit: '15' })
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    const res = await fetch(`/api/invoices?${params}`)
    if (res.ok) { const data = await res.json(); setEstimates(data.invoices || []); setTotalPages(data.totalPages || 1) }
    setLoading(false)
  }

  useEffect(() => { fetchEstimates() }, [dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [dateFrom, dateTo])

  async function convertToInvoice(id) {
    if (!confirm('Convert this estimate to a Sale Invoice?')) return
    const res = await fetch(`/api/invoices/${id}/convert`, { method: 'POST' })
    if (res.ok) { const data = await res.json(); toast.success('Converted'); window.location.href = `/bdm/billing/${data.invoice.id}` }
    else { const data = await res.json(); toast.error(data.error || 'Failed') }
  }

  const inputClass = 'rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] px-2.5 py-1.5 text-xs outline-none'

  if (loading) return <div className="flex gap-4"><div className="w-52"><SkeletonCard /></div><div className="flex-1"><SkeletonTable rows={5} cols={5} /></div></div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Estimates</h1>
        <Link href="/bdm/billing/new?type=ESTIMATE" className="flex items-center gap-2 rounded-lg bg-[var(--foreground)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 dark:bg-[var(--background)] dark:text-[var(--foreground)]"><Plus size={16} /> New Estimate</Link>
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <SaleSubMenu basePrefix="/bdm" />
        <div className="flex-1 space-y-4">
          <div className="flex items-center gap-2 ml-auto">
            <DateInput value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
            <span className="text-xs text-[var(--gray-500)]">to</span>
            <DateInput value={dateTo} onChange={e => setDateTo(e.target.value)} className={inputClass} />
          </div>
          <div className="overflow-x-auto card">
            <table className="w-full text-sm">
              <thead><tr className="table-header">
                <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Date</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Ref No</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Party</th><th className="px-4 py-3 text-left font-medium text-[var(--gray-500)]">Status</th><th className="px-4 py-3 text-right font-medium text-[var(--gray-500)]">Amount</th><th className="px-4 py-3 text-right font-medium text-[var(--gray-500)]">Actions</th>
              </tr></thead>
              <tbody>
                {estimates.length === 0 ? <tr><td colSpan={6} className="px-4 py-12 text-center text-[var(--gray-500)]"><FileCheck size={32} className="mx-auto mb-2" /><p>No estimates</p></td></tr> : estimates.map(e => (
                  <tr key={e.id} className="table-row hover:bg-[var(--primary-light)]/30 cursor-pointer" onClick={() => window.location.href = `/bdm/billing/${e.id}`}>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{new Date(e.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--foreground)]">{e.invoiceNumber}</td>
                    <td className="px-4 py-3 font-medium text-[var(--foreground)]">{e.client?.clientName || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
                    <td className="px-4 py-3 text-right font-medium">₹{(e.grandTotal || 0).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right" onClick={ev => ev.stopPropagation()}>
                      {(e.status === 'DRAFT' || e.status === 'SENT') && <button onClick={() => convertToInvoice(e.id)} className="inline-flex items-center gap-1 rounded-lg bg-blue-50 dark:bg-blue-900 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300"><ArrowUpRight size={14} /> Convert</button>}
                    </td>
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
