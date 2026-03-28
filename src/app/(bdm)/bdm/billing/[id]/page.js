'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Download, Send, CreditCard, XCircle, Edit } from 'lucide-react'
import { useToast } from '@/components/Toast'
import StatusBadge from '@/components/billing/StatusBadge'
import PaymentModal from '@/components/billing/PaymentModal'

const DOC_TYPE_LABELS = { SALE_INVOICE: 'Tax Invoice', ESTIMATE: 'Estimate', PROFORMA: 'Proforma Invoice', CREDIT_NOTE: 'Credit Note' }

export default function BdmInvoiceDetailPage() {
  const { id } = useParams()
  const toast = useToast()
  const [invoice, setInvoice] = useState(null)
  const [totalPaid, setTotalPaid] = useState(0)
  const [balance, setBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showPayment, setShowPayment] = useState(false)

  const fetchInvoice = async () => {
    try {
      const res = await fetch(`/api/invoices/${id}`)
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      setInvoice(data.invoice)
      setTotalPaid(data.totalPaid)
      setBalance(data.balance)
    } catch { toast.error('Network error') } finally { setLoading(false) }
  }

  useEffect(() => { fetchInvoice() }, [id])

  if (loading) return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" /></div>
  if (!invoice) return <div className="text-center py-20 text-zinc-500">Invoice not found</div>

  const isDraft = invoice.status === 'DRAFT'
  const isPaid = invoice.status === 'PAID'
  const isCancelled = invoice.status === 'CANCELLED'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/bdm/billing" className="rounded-lg p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"><ArrowLeft size={18} /></Link>
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{invoice.invoiceNumber}</h1>
            <p className="text-xs text-zinc-500">{DOC_TYPE_LABELS[invoice.documentType]}</p>
          </div>
          <StatusBadge status={invoice.status} />
        </div>
        <div className="flex items-center gap-2">
          <a href={`/api/invoices/${id}/pdf`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"><Download size={14} /> PDF</a>
          {!isPaid && !isCancelled && (
            <button onClick={() => setShowPayment(true)} className="flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-2 text-sm font-medium text-white dark:text-zinc-900"><CreditCard size={14} /> Record Payment</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-medium text-zinc-400 uppercase mb-2">Bill To</h3>
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{invoice.client?.clientName}</p>
                {invoice.client?.gstin && <p className="text-xs text-zinc-500 mt-1">GSTIN: {invoice.client.gstin}</p>}
                {invoice.client?.billingAddress && <p className="text-xs text-zinc-500 mt-1">{invoice.client.billingAddress}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-400">Date: <span className="text-zinc-700 dark:text-zinc-300">{new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}</span></p>
                {invoice.dueDate && <p className="text-xs text-zinc-400 mt-1">Due: <span className="text-zinc-700 dark:text-zinc-300">{new Date(invoice.dueDate).toLocaleDateString('en-IN')}</span></p>}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500">#</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500">Item</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500">Qty</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500">Rate</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500">Tax</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500">Total</th>
              </tr></thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {invoice.items?.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-zinc-400">{idx + 1}</td>
                    <td className="px-4 py-3 text-zinc-900 dark:text-zinc-100">{item.description}</td>
                    <td className="px-4 py-3 text-right">{item.qty}</td>
                    <td className="px-4 py-3 text-right">Rs.{item.rate.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-zinc-500">{item.taxPercent}%</td>
                    <td className="px-4 py-3 text-right font-medium">Rs.{item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <div className="max-w-xs ml-auto space-y-2">
              <div className="flex justify-between text-sm"><span className="text-zinc-500">Subtotal</span><span>Rs.{invoice.subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-zinc-500">GST</span><span>Rs.{invoice.totalGst.toFixed(2)}</span></div>
              <div className="flex justify-between text-base font-semibold border-t border-zinc-200 dark:border-zinc-800 pt-2"><span>Grand Total</span><span>Rs.{invoice.grandTotal.toFixed(2)}</span></div>
              {totalPaid > 0 && <div className="flex justify-between text-sm text-green-600"><span>Paid</span><span>Rs.{totalPaid.toFixed(2)}</span></div>}
              {balance > 0 && <div className="flex justify-between text-sm text-amber-600 font-medium"><span>Balance</span><span>Rs.{balance.toFixed(2)}</span></div>}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-4">Payments</h3>
          {invoice.payments?.length === 0 ? <p className="text-sm text-zinc-400">No payments</p> : (
            <div className="space-y-4">
              {invoice.payments?.map(p => (
                <div key={p.id} className="relative pl-4 border-l-2 border-zinc-200 dark:border-zinc-700">
                  <div className="absolute -left-1.5 top-1 h-3 w-3 rounded-full bg-green-500" />
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Rs.{p.amount.toFixed(2)}</p>
                  <p className="text-xs text-zinc-500">{p.mode} | {p.receiptNo || '-'}</p>
                  <p className="text-xs text-zinc-400">{new Date(p.paidAt).toLocaleDateString('en-IN')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showPayment && (
        <PaymentModal direction="IN" invoiceId={invoice.id} clientId={invoice.clientId} clientName={invoice.client?.clientName} defaultAmount={balance} onClose={() => setShowPayment(false)} onSaved={() => { setShowPayment(false); fetchInvoice() }} />
      )}
    </div>
  )
}
