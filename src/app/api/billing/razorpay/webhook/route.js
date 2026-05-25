import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyWebhookSignature } from '@/lib/razorpay'
import { resetGstCredits } from '@/lib/plans'

// POST /api/billing/razorpay/webhook
// Razorpay posts subscription lifecycle events here. We verify the HMAC
// signature over the RAW body, dedupe on the event id, then reconcile state.
export async function POST(req) {
  const raw = await req.text()
  const signature = req.headers.get('x-razorpay-signature')

  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  let payload
  try {
    payload = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Bad payload' }, { status: 400 })
  }

  const event = payload.event
  const subEntity = payload.payload?.subscription?.entity
  const paymentEntity = payload.payload?.payment?.entity
  const eventId = subEntity?.id ? `${event}:${subEntity.id}:${payload.created_at}` : `${event}:${payload.created_at}`

  // One-off invoice payment via a Razorpay Payment Link (client portal). Handled
  // before the subscription flow below, with its own idempotency on the payment id.
  if (event === 'payment_link.paid') {
    const link = payload.payload?.payment_link?.entity
    const payId = paymentEntity?.id || link?.id
    try {
      await prisma.webhookEvent.create({ data: { provider: 'razorpay', eventId: `payment_link.paid:${payId}` } })
    } catch {
      return NextResponse.json({ received: true, duplicate: true })
    }
    const invoiceId = link?.notes?.invoiceId
    if (!invoiceId) return NextResponse.json({ received: true, noInvoice: true })
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: { id: true, organizationId: true, clientId: true, grandTotal: true },
    })
    if (!invoice) return NextResponse.json({ received: true, unknownInvoice: true })

    const amount = (paymentEntity?.amount ?? link?.amount_paid ?? 0) / 100
    await prisma.payment.create({
      data: {
        organizationId: invoice.organizationId,
        invoiceId: invoice.id,
        clientId: invoice.clientId,
        amount,
        mode: 'online',
        direction: 'PAYMENT_IN',
        reference: payId,
        description: 'Online payment (Razorpay)',
      },
    })
    const agg = await prisma.payment.aggregate({
      where: { invoiceId: invoice.id, direction: 'PAYMENT_IN' },
      _sum: { amount: true },
    })
    const paid = agg._sum.amount || 0
    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { status: paid >= invoice.grandTotal ? 'PAID' : 'PARTIALLY_PAID' },
    })
    return NextResponse.json({ received: true, invoicePaid: invoice.id })
  }

  // Idempotency: skip if we've already processed this event id.
  try {
    await prisma.webhookEvent.create({ data: { provider: 'razorpay', eventId } })
  } catch {
    return NextResponse.json({ received: true, duplicate: true })
  }

  const rzpSubId = subEntity?.id
  if (!rzpSubId) return NextResponse.json({ received: true })

  const subscription = await prisma.subscription.findUnique({
    where: { razorpaySubscriptionId: rzpSubId },
    select: { id: true, organizationId: true },
  })
  if (!subscription) return NextResponse.json({ received: true, unknownSubscription: true })

  const periodEnd = subEntity.current_end ? new Date(subEntity.current_end * 1000) : null

  switch (event) {
    case 'subscription.activated':
    case 'subscription.authenticated':
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'ACTIVE', currentPeriodEnd: periodEnd },
      })
      await resetGstCredits(subscription.organizationId)
      break

    case 'subscription.charged': {
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'ACTIVE', currentPeriodEnd: periodEnd },
      })
      // Record billing invoice + payment, then replenish the period's credits.
      const amount = paymentEntity?.amount ?? 0
      const invoice = await prisma.billingInvoice.create({
        data: {
          organizationId: subscription.organizationId,
          subscriptionId: subscription.id,
          amount,
          status: 'paid',
          periodEnd,
        },
      })
      if (paymentEntity?.id) {
        await prisma.billingPayment.create({
          data: {
            organizationId: subscription.organizationId,
            billingInvoiceId: invoice.id,
            razorpayPaymentId: paymentEntity.id,
            amount,
            status: 'captured',
          },
        }).catch(() => {})
      }
      await resetGstCredits(subscription.organizationId)
      break
    }

    case 'subscription.pending':
      await prisma.subscription.update({ where: { id: subscription.id }, data: { status: 'PAST_DUE' } })
      break

    case 'subscription.halted':
    case 'subscription.paused':
      await prisma.subscription.update({ where: { id: subscription.id }, data: { status: 'PAUSED' } })
      break

    case 'subscription.cancelled':
    case 'subscription.completed':
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'CANCELLED', cancelAtPeriodEnd: true },
      })
      break

    default:
      break
  }

  return NextResponse.json({ received: true })
}
