import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { notify } from '@/lib/notify'

// GET /api/cron/deadline-reminders
// Call this daily via cron job, scheduler, or manually
// Sends reminders for tasks due within 2 days or overdue
// Also detects overdue invoices and sends notifications
export async function GET(req) {
  try {
    // Simple auth via secret key in query param
    const { searchParams } = new URL(req.url)
    const key = searchParams.get('key')

    if (key !== process.env.JWT_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const now = new Date()
    const twoDaysFromNow = new Date(now)
    twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2)

    // --- Task deadline reminders ---
    const tasks = await prisma.task.findMany({
      where: {
        status: { notIn: ['COMPLETED'] },
        deadline: { lte: twoDaysFromNow },
      },
      include: {
        client: { select: { clientName: true } },
        assignedBy: { select: { id: true, name: true, email: true } },
        teamLeader: { select: { id: true, name: true, email: true } },
      }
    })

    let sent = 0

    for (const task of tasks) {
      const deadline = new Date(task.deadline)
      const diffMs = deadline.getTime() - now.getTime()
      const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

      const taskInfo = {
        clientName: task.client?.clientName || '',
        category: task.category,
        description: task.description,
        deadline: task.deadline,
        assignedBy: task.assignedBy?.name || '',
        teamLeader: task.teamLeader?.name || '',
        status: task.status,
      }

      // Notify team leader through the unified dispatcher (preferences govern
      // the channels). Email-only today by catalog default for this event.
      if (task.teamLeader?.id) {
        await notify({
          scope: 'user',
          recipientId: task.teamLeader.id,
          organizationId: task.organizationId,
          event: 'TASK_DEADLINE_REMINDER',
          context: { task: taskInfo, daysLeft },
        })
        sent++
      }

      // BDM also notified for overdue tasks.
      if (daysLeft <= 0 && task.assignedBy?.id) {
        await notify({
          scope: 'user',
          recipientId: task.assignedBy.id,
          organizationId: task.organizationId,
          event: 'TASK_DEADLINE_REMINDER',
          context: { task: taskInfo, daysLeft },
        })
        sent++
      }
    }

    // --- Overdue invoice detection ---
    // Find invoices past dueDate that are not PAID or CANCELLED
    const overdueInvoices = await prisma.invoice.findMany({
      where: {
        dueDate: { lt: now },
        status: { notIn: ['PAID', 'CANCELLED', 'OVERDUE'] },
      },
      include: {
        client: { select: { id: true, clientName: true, bdmId: true } },
        createdBy: { select: { id: true, name: true } },
      },
    })

    let invoicesMarkedOverdue = 0

    for (const invoice of overdueInvoices) {
      // Mark invoice as overdue
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { status: 'OVERDUE' },
      })

      // Notify admins
      const admins = await prisma.user.findMany({
        where: { role: { in: ['admin', 'sub-admin'] }, isActive: true, isDeleted: false },
        select: { id: true },
      })

      const invCtx = { invoice: { id: invoice.id, invoiceNumber: invoice.invoiceNumber, grandTotal: invoice.grandTotal, client: { clientName: invoice.client.clientName } } }
      for (const admin of admins) {
        await notify({
          scope: 'user',
          recipientId: admin.id,
          organizationId: invoice.organizationId,
          event: 'INVOICE_OVERDUE',
          context: invCtx,
        })
      }
      if (invoice.client.bdmId) {
        await notify({
          scope: 'user',
          recipientId: invoice.client.bdmId,
          organizationId: invoice.organizationId,
          event: 'INVOICE_OVERDUE',
          context: invCtx,
        })
      }

      invoicesMarkedOverdue++
    }

    return NextResponse.json({
      success: true,
      tasksFound: tasks.length,
      emailsSent: sent,
      invoicesMarkedOverdue,
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
