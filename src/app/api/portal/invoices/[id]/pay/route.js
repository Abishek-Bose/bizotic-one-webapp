import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'
import { isRazorpayConfigured, createRazorpayPaymentLink } from '@/lib/razorpay'

// POST /api/portal/invoices/[id]/pay — create a Razorpay payment link for an
// outstanding invoice and return its hosted URL. Config-gated and never a
// broken action: returns 503 with { configured:false } when Razorpay is off.
export async function POST(_req, { params }) {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)
  const { id } = await params

  const invoice = await prisma.invoice.findFirst({
    where: { id, ...scope },
    select: {
      id: true, invoiceNumber: true, grandTotal: true, organizationId: true,
      client: { select: { clientName: true, email: true, phone: true } },
    },
  })
  if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })

  // Outstanding = grandTotal − payments in.
  const agg = await prisma.payment.aggregate({
    where: { invoiceId: invoice.id, direction: 'PAYMENT_IN' },
    _sum: { amount: true },
  })
  const outstanding = invoice.grandTotal - (agg._sum.amount || 0)
  if (outstanding <= 0) return NextResponse.json({ error: 'Invoice is already paid' }, { status: 400 })

  if (!isRazorpayConfigured()) {
    return NextResponse.json({ error: 'Online payment is not configured', configured: false }, { status: 503 })
  }

  try {
    const link = await createRazorpayPaymentLink({
      amount: Math.round(outstanding * 100),
      description: `Invoice ${invoice.invoiceNumber}`,
      customer: { name: invoice.client?.clientName, email: invoice.client?.email, contact: invoice.client?.phone },
      notes: { invoiceId: invoice.id, organizationId: invoice.organizationId },
    })
    return NextResponse.json({ url: link.short_url })
  } catch (err) {
    console.error('[portal pay] payment link failed:', err?.message || err)
    return NextResponse.json({ error: 'Could not start payment' }, { status: 502 })
  }
}
