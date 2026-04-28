import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { createNotification } from '@/lib/notifications'

// GET /api/billing/[id] â€” Get single invoice
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params

    const invoice = await prisma.billing.findUnique({
      where: { id },
      include: {
        task: {
          select: { id: true, category: true, description: true, status: true, assignedById: true },
        },
        client: {
          select: { id: true, clientName: true, clientShortCode: true }
        }
      }
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // BDM can only see their own invoices
    if (user.role === 'bdm' && invoice.task.assignedById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json({ invoice })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/billing/[id] â€” Update payment status (Admin only)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const { paymentStatus } = await req.json()

    if (!paymentStatus || !['PENDING', 'PAID'].includes(paymentStatus)) {
      return NextResponse.json(
        { error: 'paymentStatus must be PENDING or PAID' },
        { status: 400 }
      )
    }

    const existing = await prisma.billing.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // Skip if status isn't changing
    if (existing.paymentStatus === paymentStatus) {
      return NextResponse.json({ error: 'Payment status is already ' + paymentStatus }, { status: 400 })
    }

    // Update invoice and adjust client revenue in a transaction
    const invoice = await prisma.$transaction(async (tx) => {
      const updated = await tx.billing.update({
        where: { id },
        data: { paymentStatus },
        include: {
          task: { select: { id: true, category: true, description: true } },
          client: { select: { id: true, clientName: true, clientShortCode: true } }
        }
      })

      // Adjust client totalRevenue based on payment status change
      if (paymentStatus === 'PAID') {
        // PENDING â†’ PAID: add amount to revenue
        await tx.client.update({
          where: { id: existing.clientId },
          data: { totalRevenue: { increment: existing.amount } }
        })
      } else {
        // PAID â†’ PENDING: subtract amount from revenue
        await tx.client.update({
          where: { id: existing.clientId },
          data: { totalRevenue: { decrement: existing.amount } }
        })
      }

      return updated
    })

    // Log activity
    await prisma.activity.create({
      data: {
        taskId: existing.taskId,
        userId: user.id,
        action: 'PAYMENT_UPDATED',
        details: `Payment status changed from ${existing.paymentStatus} to ${paymentStatus} (â‚¹${existing.amount.toLocaleString()})`
      }
    })

    // Notify the BDM who created the task about payment update
    const taskOwner = await prisma.task.findUnique({
      where: { id: existing.taskId },
      select: { assignedById: true },
    })
    if (taskOwner) {
      createNotification({
        userId: taskOwner.assignedById,
        type: 'PAYMENT_UPDATED',
        title: `Payment ${paymentStatus === 'PAID' ? 'Received' : 'Reverted'}`,
        message: `Payment of â‚¹${existing.amount.toLocaleString()} marked as ${paymentStatus}`,
        link: '/bdm/billing',
      })
    }

    return NextResponse.json({ invoice })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
