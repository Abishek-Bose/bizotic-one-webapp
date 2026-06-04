'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Download, CreditCard, XCircle, Trash2, Edit } from 'lucide-react'
import { useToast } from '@/components/Toast'
import { useHasPermission } from '@/components/UserContext'
import StatusBadge from '@/components/billing/StatusBadge'
import PaymentModal from '@/components/billing/PaymentModal'

const DOC_TYPE_LABELS = { SALE_INVOICE: 'Tax Invoice', ESTIMATE: 'Estimate', PROFORMA: 'Proforma Invoice', CREDIT_NOTE: 'Credit Note' }

export default function BdmInvoiceDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const toast = useToast()
  const can = useHasPermission()
  const [invoice, setInvoice] = useState(null)
  const [totalPaid, setTotalPaid] = useState(0)
  const [balance, setBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showPayment, setShowPayment] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  // Avoid a hydration mismatch: permissions resolve client-side after mount.
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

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

  // Drafts hard-delete on the server; non-drafts soft-cancel. Mirror the
  // admin detail page so the button label and confirm match the action.
  const handleCancel = async () => {
    const isDraftDelete = invoice?.status === 'DRAFT'
    const prompt = isDraftDelete
      ? 'Delete this draft permanently? This cannot be undone.'
      : 'Cancel this invoice? It will stay in records as CANCELLED.'
    if (!confirm(prompt)) return
    setCancelling(true)
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || (isDraftDelete ? 'Failed to delete' : 'Failed to cancel')); return }
      toast.success(data.deleted ? 'Draft deleted' : 'Invoice cancelled')
      if (data.deleted) router.push('/bdm/billing')
      else fetchInvoice()
    } catch { toast.error('Network error') } finally { setCancelling(false) }
  }

  if (loading) return <div className="flex items-center justify-center py-20"><div className="size-8 animate-spin rounded-full border-2 border-[var(--card-border)] border-t-[var(--foreground)]" /></div>
  if (!invoice) return <div className="text-center py-20 text-[var(--gray-500)]">Invoice not found</div>

  const isDraft = invoice.status === 'DRAFT'
  const isPaid = invoice.status === 'PAID'
  const isCancelled = invoice.status === 'CANCELLED'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/bdm/billing" className="rounded-lg p-2 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"><ArrowLeft size={18} /></Link>
          <div>
            <h1 className="text-lg font-semibold text-[var(--foreground)]">{invoice.invoiceNumber}</h1>
            <p className="text-xs text-[var(--gray-500)]">{DOC_TYPE_LABELS[invoice.documentType]}</p>
          </div>
          <StatusBadge status={invoice.status} />
        </div>
        <div className="flex items-center gap-2">
          {!isCancelled && mounted && can('billing.edit') && (
            <Link href={`/bdm/billing/new?type=${invoice.documentType}&edit=${id}`} className="flex items-center gap-1.5 rounded-lg border border-(--card-border) px-3 py-2 text-sm text-(--gray-500) hover:bg-primary-light"><Edit size={14} /> Edit</Link>
          )}
          <a href={`/api/invoices/${id}/pdf`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] px-3 py-2 text-sm text-[var(--gray-500)] hover:bg-[var(--primary-light)]"><Download size={14} /> PDF</a>
          {!isPaid && !isCancelled && (
            <button onClick={() => setShowPayment(true)} className="flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-medium text-white dark:text-[var(--foreground)]"><CreditCard size={14} /> Record Payment</button>
          )}
          {!isPaid && !isCancelled && mounted && can('billing.delete') && (
            <button onClick={handleCancel} disabled={cancelling} className="flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-50" title={isDraft ? 'Delete this draft permanently' : 'Cancel this invoice (keeps a CANCELLED record)'}>
              {isDraft ? <Trash2 size={14} /> : <XCircle size={14} />}
              {cancelling ? (isDraft ? 'Deleting…' : 'Cancelling…') : (isDraft ? 'Delete' : 'Cancel')}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-5">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-medium text-[var(--gray-500)] uppercase mb-2">Bill To</h3>
                <p className="text-sm font-semibold text-[var(--foreground)]">{invoice.client?.clientName}</p>
                {invoice.client?.gstin && <p className="text-xs text-[var(--gray-500)] mt-1">GSTIN: {invoice.client.gstin}</p>}
                {invoice.client?.billingAddress && <p className="text-xs text-[var(--gray-500)] mt-1">{invoice.client.billingAddress}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs text-[var(--gray-500)]">Date: <span className="text-[var(--foreground)]">{new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}</span></p>
                {invoice.dueDate && <p className="text-xs text-[var(--gray-500)] mt-1">Due: <span className="text-[var(--foreground)]">{new Date(invoice.dueDate).toLocaleDateString('en-IN')}</span></p>}
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)]">#</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)]">Item</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-[var(--gray-500)]">Qty</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-[var(--gray-500)]">Rate</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-[var(--gray-500)]">Tax</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-[var(--gray-500)]">Total</th>
              </tr></thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {invoice.items?.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{idx + 1}</td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{item.description}</td>
                    <td className="px-4 py-3 text-right">{item.qty}</td>
                    <td className="px-4 py-3 text-right">₹{item.rate.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-[var(--gray-500)]">{item.taxPercent}%</td>
                    <td className="px-4 py-3 text-right font-medium">₹{item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card p-5">
            <div className="max-w-xs ml-auto space-y-2">
              <div className="flex justify-between text-sm"><span className="text-[var(--gray-500)]">Subtotal</span><span>₹{invoice.subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-[var(--gray-500)]">GST</span><span>₹{invoice.totalGst.toFixed(2)}</span></div>
              <div className="flex justify-between text-base font-semibold border-t border-[var(--card-border)] pt-2"><span>Grand Total</span><span>₹{invoice.grandTotal.toFixed(2)}</span></div>
              {totalPaid > 0 && <div className="flex justify-between text-sm text-green-600"><span>Paid</span><span>₹{totalPaid.toFixed(2)}</span></div>}
              {balance > 0 && <div className="flex justify-between text-sm text-amber-600 font-medium"><span>Balance</span><span>₹{balance.toFixed(2)}</span></div>}
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold text-[var(--foreground)] mb-4">Payments</h3>
          {invoice.payments?.length === 0 ? <p className="text-sm text-[var(--gray-500)]">No payments</p> : (
            <div className="space-y-4">
              {invoice.payments?.map(p => (
                <div key={p.id} className="relative pl-4 border-l-2 border-[var(--card-border)]">
                  <div className="absolute -left-1.5 top-1 size-3 rounded-full bg-green-500" />
                  <p className="text-sm font-medium text-[var(--foreground)]">₹{p.amount.toFixed(2)}</p>
                  <p className="text-xs text-[var(--gray-500)]">{p.mode} | {p.receiptNo || '-'}</p>
                  <p className="text-xs text-[var(--gray-500)]">{new Date(p.paidAt).toLocaleDateString('en-IN')}</p>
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
