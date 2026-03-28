'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Download, Send, CreditCard, XCircle, Edit, FileText } from 'lucide-react'
import { useToast } from '@/components/Toast'
import StatusBadge from '@/components/billing/StatusBadge'
import PaymentModal from '@/components/billing/PaymentModal'

const DOC_TYPE_LABELS = {
  SALE_INVOICE: 'Tax Invoice',
  ESTIMATE: 'Estimate / Quotation',
  PROFORMA: 'Proforma Invoice',
  CREDIT_NOTE: 'Credit Note',
  DELIVERY_CHALLAN: 'Delivery Challan',
  SALE_ORDER: 'Sale Order',
}

export default function InvoiceDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const toast = useToast()

  const [invoice, setInvoice] = useState(null)
  const [totalPaid, setTotalPaid] = useState(0)
  const [balance, setBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showPayment, setShowPayment] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const fetchInvoice = async () => {
    try {
      const res = await fetch(`/api/invoices/${id}`)
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to load invoice')
        return
      }
      setInvoice(data.invoice)
      setTotalPaid(data.totalPaid)
      setBalance(data.balance)
    } catch {
      toast.error('Network error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchInvoice() }, [id])

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this invoice?')) return
    setCancelling(true)
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to cancel')
        return
      }
      toast.success('Invoice cancelled')
      fetchInvoice()
    } catch {
      toast.error('Network error')
    } finally {
      setCancelling(false)
    }
  }

  const handleSendEmail = async () => {
    try {
      const res = await fetch(`/api/invoices/${id}/send`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to send')
        return
      }
      toast.success('Invoice sent via email')
      fetchInvoice()
    } catch {
      toast.error('Network error')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 dark:border-zinc-600 border-t-zinc-900 dark:border-t-zinc-100" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="text-center py-20 text-zinc-500 dark:text-zinc-400">
        Invoice not found
      </div>
    )
  }

  const isDraft = invoice.status === 'DRAFT'
  const isPaid = invoice.status === 'PAID'
  const isCancelled = invoice.status === 'CANCELLED'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/billing"
            className="rounded-lg p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {invoice.invoiceNumber}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {DOC_TYPE_LABELS[invoice.documentType] || invoice.documentType}
            </p>
          </div>
          <StatusBadge status={invoice.status} />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {isDraft && (
            <Link
              href={`/admin/billing/new?type=${invoice.documentType}&edit=${id}`}
              className="flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <Edit size={14} /> Edit
            </Link>
          )}
          <a
            href={`/api/invoices/${id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Download size={14} /> PDF
          </a>
          {!isPaid && !isCancelled && (
            <>
              <button
                onClick={handleSendEmail}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <Send size={14} /> Email
              </button>
              <button
                onClick={() => setShowPayment(true)}
                className="flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
              >
                <CreditCard size={14} /> Record Payment
              </button>
            </>
          )}
          {isDraft && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
            >
              <XCircle size={14} /> Cancel
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoice Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Party & Invoice Header */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase mb-2">Bill To</h3>
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{invoice.client?.clientName}</p>
                {invoice.client?.gstin && <p className="text-xs text-zinc-500 mt-1">GSTIN: {invoice.client.gstin}</p>}
                {invoice.client?.billingAddress && <p className="text-xs text-zinc-500 mt-1">{invoice.client.billingAddress}</p>}
                {invoice.client?.phone && <p className="text-xs text-zinc-500 mt-1">Phone: {invoice.client.phone}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-400">Date: <span className="text-zinc-700 dark:text-zinc-300">{new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}</span></p>
                {invoice.dueDate && <p className="text-xs text-zinc-400 mt-1">Due: <span className="text-zinc-700 dark:text-zinc-300">{new Date(invoice.dueDate).toLocaleDateString('en-IN')}</span></p>}
                <p className="text-xs text-zinc-400 mt-1">Payment: <span className="text-zinc-700 dark:text-zinc-300 capitalize">{invoice.paymentMode}</span></p>
                {invoice.stateOfSupply && <p className="text-xs text-zinc-400 mt-1">Supply: <span className="text-zinc-700 dark:text-zinc-300">{invoice.stateOfSupply}</span></p>}
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">Item</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">HSN</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase">Qty</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">Unit</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase">Rate</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase">Tax</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {invoice.items?.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-zinc-400">{idx + 1}</td>
                    <td className="px-4 py-3 text-zinc-900 dark:text-zinc-100">{item.description}</td>
                    <td className="px-4 py-3 text-zinc-500">{item.hsnCode || '-'}</td>
                    <td className="px-4 py-3 text-right text-zinc-900 dark:text-zinc-100">{item.qty}</td>
                    <td className="px-4 py-3 text-zinc-500">{item.unit || '-'}</td>
                    <td className="px-4 py-3 text-right text-zinc-900 dark:text-zinc-100">Rs.{item.rate.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-zinc-500">{item.taxPercent}%</td>
                    <td className="px-4 py-3 text-right font-medium text-zinc-900 dark:text-zinc-100">Rs.{item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* GST Breakdown & Totals */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <div className="max-w-xs ml-auto space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Subtotal</span>
                <span className="text-zinc-900 dark:text-zinc-100">Rs.{invoice.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">GST</span>
                <span className="text-zinc-900 dark:text-zinc-100">Rs.{invoice.totalGst.toFixed(2)}</span>
              </div>
              {invoice.roundOff !== 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Round Off</span>
                  <span className="text-zinc-900 dark:text-zinc-100">Rs.{invoice.roundOff.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold border-t border-zinc-200 dark:border-zinc-800 pt-2">
                <span className="text-zinc-900 dark:text-zinc-100">Grand Total</span>
                <span className="text-zinc-900 dark:text-zinc-100">Rs.{invoice.grandTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-green-600 dark:text-green-400">
                <span>Paid</span>
                <span>Rs.{totalPaid.toFixed(2)}</span>
              </div>
              {balance > 0 && (
                <div className="flex justify-between text-sm text-amber-600 dark:text-amber-400 font-medium">
                  <span>Balance Due</span>
                  <span>Rs.{balance.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
              <h3 className="text-xs font-medium text-zinc-400 uppercase mb-2">Notes</h3>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">{invoice.notes}</p>
            </div>
          )}
        </div>

        {/* Right Sidebar — Payment Timeline */}
        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-4">Payment Timeline</h3>
            {invoice.payments?.length === 0 ? (
              <p className="text-sm text-zinc-400 dark:text-zinc-500">No payments recorded</p>
            ) : (
              <div className="space-y-4">
                {invoice.payments?.map(p => (
                  <div key={p.id} className="relative pl-4 border-l-2 border-zinc-200 dark:border-zinc-700">
                    <div className="absolute -left-1.5 top-1 h-3 w-3 rounded-full bg-green-500" />
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Rs.{p.amount.toFixed(2)}</p>
                    <p className="text-xs text-zinc-500">{p.mode} | {p.receiptNo || 'No receipt'}</p>
                    <p className="text-xs text-zinc-400">{new Date(p.paidAt).toLocaleDateString('en-IN')}</p>
                    {p.description && <p className="text-xs text-zinc-400 mt-1">{p.description}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Created By */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <h3 className="text-xs font-medium text-zinc-400 uppercase mb-2">Created By</h3>
            <p className="text-sm text-zinc-900 dark:text-zinc-100">{invoice.createdBy?.name}</p>
            <p className="text-xs text-zinc-500">{new Date(invoice.createdAt).toLocaleDateString('en-IN')}</p>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <PaymentModal
          direction="IN"
          invoiceId={invoice.id}
          clientId={invoice.clientId}
          clientName={invoice.client?.clientName}
          defaultAmount={balance}
          onClose={() => setShowPayment(false)}
          onSaved={() => {
            setShowPayment(false)
            fetchInvoice()
          }}
        />
      )}
    </div>
  )
}
