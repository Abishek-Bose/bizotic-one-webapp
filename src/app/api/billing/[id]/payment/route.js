import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { createNotification } from '@/lib/notifications'
import { logBillingActivity } from '@/lib/billingActivity'
import { billingLink } from '@/lib/notificationLinks'

// POST /api/billing/[id]/payment â€” Record a payment against an invoice
export async function POST(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const body = await req.json()
    const { amount, mode = 'cash', reference, description } = body

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json({ error: 'amount must be a positive number' }, { status: 400 })
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        payments: true,
        client: { select: { id: true, clientName: true } },
      },
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    if (invoice.status === 'CANCELLED') {
      return NextResponse.json({ error: 'Cannot record payment on a cancelled invoice' }, { status: 400 })
    }

    // Calculate already paid
    const alreadyPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0)
    const remaining = invoice.grandTotal - alreadyPaid

    if (amount > remaining + 0.01) {
      return NextResponse.json(
        { error: `Payment exceeds outstanding balance. Remaining: â‚¹${remaining.toFixed(2)}` },
        { status: 400 }
      )
    }

    // Generate receipt number
    const paymentCount = await prisma.payment.count()
    const receiptNo = `RCP/${String(paymentCount + 1).padStart(4, '0')}`

    // Determine new invoice status
    const totalAfterPayment = alreadyPaid + amount
    let newStatus
    if (totalAfterPayment >= invoice.grandTotal - 0.01) {
      newStatus = 'PAID'
    } else {
      newStatus = 'PARTIALLY_PAID'
    }

    // Create payment and update invoice status in a transaction
    const [payment] = await prisma.$transaction([
      prisma.payment.create({
        data: {
          invoiceId: id,
          clientId: invoice.clientId,
          amount,
          mode,
          direction: 'PAYMENT_IN',
          receiptNo,
          reference: reference || null,
          description: description || null,
        },
      }),
      prisma.invoice.update({
        where: { id },
        data: { status: newStatus },
      }),
    ])

    await logBillingActivity(
      'PAYMENT_RECORDED',
      `Payment of Rs.${amount.toFixed(2)} via ${mode} recorded for invoice ${invoice.invoiceNumber} (${receiptNo})`,
      user.id
    )

    // Notify invoice creator (look up role to route to the right billing page)
    if (invoice.createdById !== user.id) {
      const creator = await prisma.user.findUnique({
        where: { id: invoice.createdById },
        select: { role: true },
      })
      createNotification({
        userId: invoice.createdById,
        type: 'PAYMENT_RECEIVED',
        title: 'Payment Recorded',
        message: `₹${amount.toLocaleString()} received for invoice ${invoice.invoiceNumber} (${invoice.client.clientName})`,
        link: billingLink(creator?.role || 'admin'),
      })
    }

    return NextResponse.json({
      payment,
      invoiceStatus: newStatus,
      totalPaid: totalAfterPayment,
      remaining: invoice.grandTotal - totalAfterPayment,
    }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
