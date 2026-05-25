import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { notify } from '@/lib/notify'
import { isAdmin } from '@/lib/roles'

// GET /api/billing â€” List all invoices (Admin, BDM)
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const billingStatus = searchParams.get('billingStatus')
    const paymentStatus = searchParams.get('paymentStatus')
    const clientId = searchParams.get('clientId')
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    const where = {}

    if (billingStatus) where.billingStatus = billingStatus
    if (paymentStatus) where.paymentStatus = paymentStatus
    if (clientId) where.clientId = clientId

    // Date range filter on invoiceDate
    if (from || to) {
      where.invoiceDate = {}
      if (from) where.invoiceDate.gte = new Date(from)
      if (to) where.invoiceDate.lte = new Date(to + 'T23:59:59.999Z')
    }

    // Non-admin sees only invoices for tasks they created OR were assigned to.
    // Admin/sub-admin see every billing row.
    if (!isAdmin(user)) {
      where.task = {
        OR: [
          { assignedById: user.id },
          { teamLeaderId: user.id },
        ],
      }
    }

    const [invoices, total] = await Promise.all([
      db.billing.findMany({
        where,
        include: {
          task: {
            select: { id: true, category: true, description: true, status: true }
          },
          client: {
            select: { id: true, clientName: true, clientShortCode: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.billing.count({ where })
    ])

    return NextResponse.json({ invoices, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/billing â€” Create invoice after task completion (BDM only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { taskId, amount } = await req.json()

    if (!taskId || amount === undefined || amount === null) {
      return NextResponse.json({ error: 'taskId and amount are required' }, { status: 400 })
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json({ error: 'Amount must be a positive number' }, { status: 400 })
    }

    // Verify task exists and belongs to this BDM
    const task = await db.task.findUnique({ where: { id: taskId } })
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    if (task.assignedById !== user.id) {
      return NextResponse.json({ error: 'This task does not belong to you' }, { status: 403 })
    }

    // Task must be completed before invoicing
    if (task.status !== 'COMPLETED') {
      return NextResponse.json(
        { error: 'Cannot create invoice â€” task is not yet completed' },
        { status: 400 }
      )
    }

    // Check if invoice already exists for this task
    const existingInvoice = await db.billing.findFirst({
      where: { taskId }
    })

    if (existingInvoice) {
      return NextResponse.json(
        { error: 'Invoice already exists for this task' },
        { status: 409 }
      )
    }

    // Create invoice (revenue updates only when admin marks as PAID)
    const invoice = await db.billing.create({
      data: {
        taskId,
        clientId: task.clientId,
        amount,
        billingStatus: 'INVOICED',
        paymentStatus: 'PENDING',
        invoiceDate: new Date()
      },
      include: {
        task: { select: { id: true, category: true, description: true } },
        client: { select: { id: true, clientName: true, clientShortCode: true } }
      }
    })

    // Log activity
    await db.activity.create({
      data: {
        taskId,
        userId: user.id,
        action: 'INVOICE_CREATED',
        details: `Invoice created for ₹${amount.toLocaleString()}`
      }
    })

    // Notify all admins about new invoice. Admin recipients always go to
    // /admin/billing.
    const admins = await db.user.findMany({
      where: { role: { in: ['admin', 'sub-admin'] }, isActive: true, isDeleted: false },
      select: { id: true },
    })
    for (const admin of admins) {
      notify({
        scope: 'user',
        recipientId: admin.id,
        organizationId: user.organizationId,
        event: 'INVOICE_CREATED',
        context: { invoice: { id: invoice.id, invoiceNumber: invoice.invoiceNumber || '', grandTotal: amount, client: { clientName: invoice.client.clientName } } },
      })
    }

    return NextResponse.json({ invoice }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
