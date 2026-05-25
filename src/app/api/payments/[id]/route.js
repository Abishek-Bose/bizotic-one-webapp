import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/payments/[id] â€” Get single payment
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const payment = await db.payment.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        invoice: { select: { id: true, invoiceNumber: true, grandTotal: true, status: true } },
      },
    })

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
    }

    return NextResponse.json({ payment })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/payments/[id] â€” Update payment
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()

    const existing = await db.payment.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
    }

    const payment = await db.payment.update({
      where: { id },
      data: {
        ...(body.amount !== undefined && { amount: parseFloat(body.amount) }),
        ...(body.mode !== undefined && { mode: body.mode }),
        ...(body.reference !== undefined && { reference: body.reference || null }),
        ...(body.description !== undefined && { description: body.description || null }),
        ...(body.attachmentUrl !== undefined && { attachmentUrl: body.attachmentUrl || null }),
        ...(body.paidAt !== undefined && { paidAt: new Date(body.paidAt) }),
      },
      include: {
        client: { select: { id: true, clientName: true } },
        invoice: { select: { id: true, invoiceNumber: true } },
      },
    })

    return NextResponse.json({ payment })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/payments/[id] â€” Delete payment (admin only)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const existing = await db.payment.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
    }

    await db.payment.delete({ where: { id } })

    // If linked to an invoice, recalculate invoice status
    if (existing.invoiceId) {
      const invoice = await db.invoice.findUnique({
        where: { id: existing.invoiceId },
        include: { payments: true },
      })

      if (invoice) {
        const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0)
        let newStatus
        if (totalPaid <= 0) {
          newStatus = invoice.status === 'CANCELLED' ? 'CANCELLED' : 'SENT'
        } else if (totalPaid >= invoice.grandTotal - 0.01) {
          newStatus = 'PAID'
        } else {
          newStatus = 'PARTIALLY_PAID'
        }

        await db.invoice.update({
          where: { id: existing.invoiceId },
          data: { status: newStatus },
        })
      }
    }

    return NextResponse.json({ success: true, message: 'Payment deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
