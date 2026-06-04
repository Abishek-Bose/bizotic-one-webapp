import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/payments â€” List payments
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const direction = searchParams.get('direction') // PAYMENT_IN or PAYMENT_OUT
    const clientId = searchParams.get('clientId')
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)

    const where = {}

    if (direction) where.direction = direction
    if (clientId) where.clientId = clientId

    if (from || to) {
      where.paidAt = {}
      if (from) where.paidAt.gte = new Date(from)
      if (to) where.paidAt.lte = new Date(to + 'T23:59:59.999Z')
    }

    // BDM sees only payments for their clients
    if (user.role === 'bdm') {
      where.client = { bdmId: user.id }
    }

    const [payments, total] = await Promise.all([
      db.payment.findMany({
        where,
        include: {
          client: { select: { id: true, clientName: true, clientShortCode: true } },
          invoice: { select: { id: true, invoiceNumber: true, grandTotal: true } },
        },
        orderBy: { paidAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.payment.count({ where }),
    ])

    return NextResponse.json({ payments, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/payments â€” Create a standalone payment (payment-in or payment-out)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { clientId, amount, mode = 'cash', direction = 'PAYMENT_IN', invoiceId, reference, description } = body

    if (!clientId) {
      return NextResponse.json({ error: 'clientId is required' }, { status: 400 })
    }

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json({ error: 'amount must be a positive number' }, { status: 400 })
    }

    if (!['PAYMENT_IN', 'PAYMENT_OUT'].includes(direction)) {
      return NextResponse.json({ error: 'direction must be PAYMENT_IN or PAYMENT_OUT' }, { status: 400 })
    }

    // Verify client exists
    const client = await db.client.findUnique({ where: { id: clientId } })
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    // If linked to an invoice, load it with prior payments so we can both
    // reject overpayment AND auto-transition Invoice.status. The legacy
    // `/api/billing/[id]/payment` endpoint already does this for the Billing
    // model; mirroring it here keeps the new Invoice surface from leaving
    // fully-paid invoices stuck on DRAFT.
    let invoice = null
    if (invoiceId) {
      invoice = await db.invoice.findUnique({
        where: { id: invoiceId },
        include: { payments: true },
      })
      if (!invoice) {
        return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
      }
      if (direction === 'PAYMENT_IN' && invoice.status === 'CANCELLED') {
        return NextResponse.json(
          { error: 'Cannot record payment on a cancelled invoice' },
          { status: 400 },
        )
      }
      if (direction === 'PAYMENT_IN') {
        const alreadyPaid = invoice.payments.reduce((s, p) => s + p.amount, 0)
        const remaining = invoice.grandTotal - alreadyPaid
        if (amount > remaining + 0.01) {
          return NextResponse.json(
            { error: `Payment exceeds outstanding balance. Remaining: ₹${remaining.toFixed(2)}` },
            { status: 400 },
          )
        }
      }
    }

    // Generate receipt number
    const paymentCount = await db.payment.count()
    const prefix = direction === 'PAYMENT_IN' ? 'RCP' : 'PAY'
    const receiptNo = `${prefix}/${String(paymentCount + 1).padStart(4, '0')}`

    // Auto-transition Invoice.status for PAYMENT_IN against a non-cancelled
    // invoice: PAID when cumulative paid covers grandTotal (within 0.01),
    // PARTIALLY_PAID otherwise.
    let newInvoiceStatus = null
    if (invoice && direction === 'PAYMENT_IN' && invoice.status !== 'CANCELLED') {
      const alreadyPaid = invoice.payments.reduce((s, p) => s + p.amount, 0)
      const totalAfterPayment = alreadyPaid + amount
      newInvoiceStatus =
        totalAfterPayment >= invoice.grandTotal - 0.01 ? 'PAID' : 'PARTIALLY_PAID'
    }

    const ops = [
      db.payment.create({
        data: {
          clientId,
          amount,
          mode,
          direction,
          invoiceId: invoiceId || null,
          receiptNo,
          reference: reference || null,
          description: description || null,
        },
        include: {
          client: { select: { id: true, clientName: true } },
          invoice: { select: { id: true, invoiceNumber: true } },
        },
      }),
    ]
    if (invoice && newInvoiceStatus && newInvoiceStatus !== invoice.status) {
      ops.push(db.invoice.update({
        where: { id: invoiceId },
        data: { status: newInvoiceStatus },
      }))
    }

    const [payment] = await db.$transaction(ops)

    return NextResponse.json(
      { payment, invoiceStatus: newInvoiceStatus ?? invoice?.status ?? null },
      { status: 201 },
    )
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
