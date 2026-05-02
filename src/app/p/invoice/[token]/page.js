import prisma from '@/lib/prisma'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default async function PublicInvoicePage({ params }) {
  const { token } = await params
  const invoice = await prisma.invoice.findUnique({
    where: { publicToken: token },
    include: {
      items: true,
      client: { select: { clientName: true, billingAddress: true, gstin: true, phone: true } },
      payments: { select: { amount: true } },
    },
  })

  if (!invoice) notFound()

  const totalCgst = invoice.items.reduce((s, i) => s + (i.cgst || 0), 0)
  const totalSgst = invoice.items.reduce((s, i) => s + (i.sgst || 0), 0)
  const totalIgst = invoice.items.reduce((s, i) => s + (i.igst || 0), 0)
  const paid = invoice.payments.reduce((s, p) => s + p.amount, 0)
  const balance = Math.max(0, invoice.grandTotal - paid)

  return (
    <div style={{ minHeight: '100vh', background: '#f3f4f6', padding: '24px 12px', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 720, margin: '0 auto', background: '#fff', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ background: '#1f2937', color: '#fff', padding: '24px 28px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <p style={{ fontSize: 11, opacity: 0.7, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Invoice</p>
              <h1 style={{ fontSize: 22, fontWeight: 700, margin: '4px 0 0' }}>{invoice.invoiceNumber}</h1>
              <p style={{ fontSize: 12, opacity: 0.7, margin: '2px 0 0' }}>
                {new Date(invoice.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: 11, opacity: 0.7, margin: 0 }}>Amount Due</p>
              <p style={{ fontSize: 24, fontWeight: 700, margin: '2px 0 0' }}>₹{fmt(balance)}</p>
              <span style={{
                display: 'inline-block', marginTop: 4, padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                background: balance === 0 ? '#16a34a' : '#f59e0b', color: '#fff',
              }}>
                {balance === 0 ? 'PAID' : invoice.status}
              </span>
            </div>
          </div>
        </div>

        {/* Parties */}
        <div style={{ padding: 28, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div>
            <p style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', margin: 0 }}>From</p>
            <p style={{ fontSize: 14, fontWeight: 600, margin: '4px 0 2px' }}>{invoice.companyName || '—'}</p>
            {invoice.companyAddress && <p style={{ fontSize: 12, color: '#4b5563', margin: 0 }}>{invoice.companyAddress}</p>}
            {invoice.companyGstin && <p style={{ fontSize: 12, color: '#4b5563', margin: '2px 0 0' }}>GSTIN: {invoice.companyGstin}</p>}
          </div>
          <div>
            <p style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', margin: 0 }}>Bill To</p>
            <p style={{ fontSize: 14, fontWeight: 600, margin: '4px 0 2px' }}>{invoice.client?.clientName || '—'}</p>
            {invoice.client?.billingAddress && <p style={{ fontSize: 12, color: '#4b5563', margin: 0 }}>{invoice.client.billingAddress}</p>}
            {invoice.client?.gstin && <p style={{ fontSize: 12, color: '#4b5563', margin: '2px 0 0' }}>GSTIN: {invoice.client.gstin}</p>}
          </div>
        </div>

        {/* Items */}
        <div style={{ padding: '0 28px 16px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f9fafb', textAlign: 'left' }}>
                <th style={{ padding: '8px 6px', fontSize: 11, color: '#6b7280', textTransform: 'uppercase', fontWeight: 600 }}>Item</th>
                <th style={{ padding: '8px 6px', fontSize: 11, color: '#6b7280', textTransform: 'uppercase', fontWeight: 600, textAlign: 'right' }}>Qty</th>
                <th style={{ padding: '8px 6px', fontSize: 11, color: '#6b7280', textTransform: 'uppercase', fontWeight: 600, textAlign: 'right' }}>Rate</th>
                <th style={{ padding: '8px 6px', fontSize: 11, color: '#6b7280', textTransform: 'uppercase', fontWeight: 600, textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map(it => (
                <tr key={it.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px 6px' }}>{it.description}</td>
                  <td style={{ padding: '10px 6px', textAlign: 'right' }}>{it.qty} {it.unit || ''}</td>
                  <td style={{ padding: '10px 6px', textAlign: 'right' }}>₹{fmt(it.rate)}</td>
                  <td style={{ padding: '10px 6px', textAlign: 'right', fontWeight: 600 }}>₹{fmt(it.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div style={{ padding: '0 28px 24px', display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: 280 }}>
            <Row label="Subtotal" value={`₹${fmt(invoice.subtotal)}`} />
            {invoice.discountTotal > 0 && <Row label="Discount" value={`-₹${fmt(invoice.discountTotal)}`} />}
            {totalCgst > 0 && <Row label="CGST" value={`₹${fmt(totalCgst)}`} />}
            {totalSgst > 0 && <Row label="SGST" value={`₹${fmt(totalSgst)}`} />}
            {totalIgst > 0 && <Row label="IGST" value={`₹${fmt(totalIgst)}`} />}
            {invoice.roundOff !== 0 && <Row label="Round Off" value={`₹${fmt(invoice.roundOff)}`} />}
            <div style={{ borderTop: '2px solid #1f2937', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 700 }}>Grand Total</span>
              <span style={{ fontWeight: 700 }}>₹{fmt(invoice.grandTotal)}</span>
            </div>
            {paid > 0 && (
              <>
                <Row label="Paid" value={`₹${fmt(paid)}`} />
                <Row label="Balance Due" value={`₹${fmt(balance)}`} bold />
              </>
            )}
          </div>
        </div>

        {/* UPI Pay */}
        {invoice.upiQrUrl && balance > 0 && (
          <div style={{ borderTop: '1px solid #e5e7eb', padding: 24, textAlign: 'center', background: '#fafafa' }}>
            <p style={{ fontSize: 13, fontWeight: 600, margin: '0 0 8px' }}>Scan to Pay (UPI)</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={invoice.upiQrUrl} alt="UPI QR" width="160" height="160" style={{ borderRadius: 8 }} />
          </div>
        )}

        {invoice.bankName && (
          <div style={{ padding: '16px 28px', background: '#fafafa', borderTop: '1px solid #e5e7eb', fontSize: 12, color: '#4b5563' }}>
            <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#1f2937' }}>Bank Details</p>
            <p style={{ margin: 0 }}>{invoice.bankName} · A/c {invoice.bankAccountNo} · IFSC {invoice.bankIfsc}</p>
          </div>
        )}

        <div style={{ padding: 16, textAlign: 'center', fontSize: 11, color: '#9ca3af' }}>
          Thank you for your business
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, bold }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 13, fontWeight: bold ? 700 : 400 }}>
      <span style={{ color: '#6b7280' }}>{label}</span>
      <span>{value}</span>
    </div>
  )
}
