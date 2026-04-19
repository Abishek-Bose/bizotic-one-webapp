'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Download, Send, CreditCard, XCircle, Edit, FileText, Link as LinkIcon, FileBadge2, Copy } from 'lucide-react'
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
  const [shareUrl, setShareUrl] = useState('')
  const [generatingIrn, setGeneratingIrn] = useState(false)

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

  const handleShareLink = async () => {
    try {
      const res = await fetch(`/api/invoices/${id}/share-link`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      const url = `${window.location.origin}/p/invoice/${data.token}`
      setShareUrl(url)
      try { await navigator.clipboard.writeText(url) } catch { /* ignore */ }
      toast.success('Public link copied to clipboard')
    } catch {
      toast.error('Network error')
    }
  }

  const handleGenerateIrn = async () => {
    if (!confirm('Generate IRN for this invoice? (Submits to e-invoice provider)')) return
    setGeneratingIrn(true)
    try {
      const res = await fetch(`/api/invoices/${id}/einvoice`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }
      toast.success(data.mock ? 'IRN generated (mock provider — set EINVOICE_PROVIDER for real IRP)' : 'IRN generated')
      fetchInvoice()
    } catch {
      toast.error('Network error')
    } finally {
      setGeneratingIrn(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--card-border)] dark:border-[var(--card-border)] border-t-[var(--foreground)] dark:border-t-zinc-100" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="text-center py-20 text-[var(--gray-500)]">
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
            className="rounded-lg p-2 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)] hover:bg-[var(--primary-light)]"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-[var(--foreground)]">
              {invoice.invoiceNumber}
            </h1>
            <p className="text-xs text-[var(--gray-500)]">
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
              className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] px-3 py-2 text-sm text-[var(--gray-500)] hover:bg-[var(--primary-light)]"
            >
              <Edit size={14} /> Edit
            </Link>
          )}
          <a
            href={`/api/invoices/${id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] px-3 py-2 text-sm text-[var(--gray-500)] hover:bg-[var(--primary-light)]"
          >
            <Download size={14} /> PDF
          </a>
          <button
            onClick={handleShareLink}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] px-3 py-2 text-sm text-[var(--gray-500)] hover:bg-[var(--primary-light)]"
            title="Public view link (no login)"
          >
            <LinkIcon size={14} /> Share Link
          </button>
          {(invoice.documentType === 'SALE_INVOICE' || invoice.documentType === 'CREDIT_NOTE') && !invoice.irn && !isCancelled && (
            <button
              onClick={handleGenerateIrn}
              disabled={generatingIrn}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--info)] px-3 py-2 text-sm text-[var(--info)] hover:bg-[var(--info-light)] disabled:opacity-50"
              title="Generate IRN via e-invoice provider"
            >
              <FileBadge2 size={14} /> {generatingIrn ? 'Generating...' : 'Generate E-Invoice'}
            </button>
          )}
          {!isPaid && !isCancelled && (
            <>
              <button
                onClick={handleSendEmail}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] px-3 py-2 text-sm text-[var(--gray-500)] hover:bg-[var(--primary-light)]"
              >
                <Send size={14} /> Email
              </button>
              <button
                onClick={() => setShowPayment(true)}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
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

      {/* E-Invoice + Share-link banner */}
      {(invoice.irn || shareUrl) && (
        <div className="card p-3 mb-4 flex flex-wrap items-center gap-3 text-xs" style={{ background: 'var(--info-light)' }}>
          {invoice.irn && (
            <span className="flex items-center gap-1.5">
              <FileBadge2 size={13} style={{ color: 'var(--info)' }} />
              <span className="font-medium" style={{ color: 'var(--foreground)' }}>IRN:</span>
              <span className="font-mono">{invoice.irn.slice(0, 16)}…</span>
              <span className="font-medium ml-2">Ack:</span>
              <span className="font-mono">{invoice.ackNumber}</span>
              {invoice.eInvoiceStatus === 'GENERATED_MOCK' && (
                <span className="ml-2 rounded bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">MOCK</span>
              )}
            </span>
          )}
          {shareUrl && (
            <span className="flex items-center gap-1.5 ml-auto">
              <LinkIcon size={13} style={{ color: 'var(--info)' }} />
              <code className="rounded bg-white dark:bg-zinc-800 px-2 py-0.5 text-[11px]">{shareUrl}</code>
              <button
                onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success('Copied') }}
                className="rounded border border-[var(--card-border)] p-1 hover:bg-[var(--background)]"
                title="Copy"
              >
                <Copy size={11} />
              </button>
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoice Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Party & Invoice Header */}
          <div className="card p-5">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-medium text-[var(--gray-500)] uppercase mb-2">Bill To</h3>
                <p className="text-sm font-semibold text-[var(--foreground)]">{invoice.client?.clientName}</p>
                {invoice.client?.gstin && <p className="text-xs text-[var(--gray-500)] mt-1">GSTIN: {invoice.client.gstin}</p>}
                {invoice.client?.billingAddress && <p className="text-xs text-[var(--gray-500)] mt-1">{invoice.client.billingAddress}</p>}
                {invoice.client?.phone && <p className="text-xs text-[var(--gray-500)] mt-1">Phone: {invoice.client.phone}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs text-[var(--gray-500)]">Date: <span className="text-[var(--foreground)]">{new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}</span></p>
                {invoice.dueDate && <p className="text-xs text-[var(--gray-500)] mt-1">Due: <span className="text-[var(--foreground)]">{new Date(invoice.dueDate).toLocaleDateString('en-IN')}</span></p>}
                <p className="text-xs text-[var(--gray-500)] mt-1">Payment: <span className="text-[var(--foreground)] capitalize">{invoice.paymentMode}</span></p>
                {invoice.stateOfSupply && <p className="text-xs text-[var(--gray-500)] mt-1">Supply: <span className="text-[var(--foreground)]">{invoice.stateOfSupply}</span></p>}
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">Item</th>
                  <th className="px-4 py-3 text-left">HSN</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-left">Unit</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                  <th className="px-4 py-3 text-right">Tax</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {invoice.items?.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{idx + 1}</td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{item.description}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{item.hsnCode || '-'}</td>
                    <td className="px-4 py-3 text-right text-[var(--foreground)]">{item.qty}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{item.unit || '-'}</td>
                    <td className="px-4 py-3 text-right text-[var(--foreground)]">Rs.{item.rate.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-[var(--gray-500)]">{item.taxPercent}%</td>
                    <td className="px-4 py-3 text-right font-medium text-[var(--foreground)]">Rs.{item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* GST Breakdown & Totals */}
          <div className="card p-5">
            <div className="max-w-xs ml-auto space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--gray-500)]">Subtotal</span>
                <span className="text-[var(--foreground)]">Rs.{invoice.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--gray-500)]">GST</span>
                <span className="text-[var(--foreground)]">Rs.{invoice.totalGst.toFixed(2)}</span>
              </div>
              {invoice.roundOff !== 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--gray-500)]">Round Off</span>
                  <span className="text-[var(--foreground)]">Rs.{invoice.roundOff.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold border-t border-[var(--card-border)] pt-2">
                <span className="text-[var(--foreground)]">Grand Total</span>
                <span className="text-[var(--foreground)]">Rs.{invoice.grandTotal.toFixed(2)}</span>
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
            <div className="card p-5">
              <h3 className="text-xs font-medium text-[var(--gray-500)] uppercase mb-2">Notes</h3>
              <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">{invoice.notes}</p>
            </div>
          )}
        </div>

        {/* Right Sidebar — Payment Timeline */}
        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-[var(--foreground)] mb-4">Payment Timeline</h3>
            {invoice.payments?.length === 0 ? (
              <p className="text-sm text-[var(--gray-500)]">No payments recorded</p>
            ) : (
              <div className="space-y-4">
                {invoice.payments?.map(p => (
                  <div key={p.id} className="relative pl-4 border-l-2 border-[var(--card-border)]">
                    <div className="absolute -left-1.5 top-1 h-3 w-3 rounded-full bg-green-500" />
                    <p className="text-sm font-medium text-[var(--foreground)]">Rs.{p.amount.toFixed(2)}</p>
                    <p className="text-xs text-[var(--gray-500)]">{p.mode} | {p.receiptNo || 'No receipt'}</p>
                    <p className="text-xs text-[var(--gray-500)]">{new Date(p.paidAt).toLocaleDateString('en-IN')}</p>
                    {p.description && <p className="text-xs text-[var(--gray-500)] mt-1">{p.description}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Created By */}
          <div className="card p-5">
            <h3 className="text-xs font-medium text-[var(--gray-500)] uppercase mb-2">Created By</h3>
            <p className="text-sm text-[var(--foreground)]">{invoice.createdBy?.name}</p>
            <p className="text-xs text-[var(--gray-500)]">{new Date(invoice.createdAt).toLocaleDateString('en-IN')}</p>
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
