import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
// GET /api/billing/recurring — List recurring invoice schedules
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
    const activeOnly = searchParams.get('active') === 'true'

    const where = {}
    if (activeOnly) where.active = true

    const schedules = await db.recurringInvoice.findMany({
      where,
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            documentType: true,
            grandTotal: true,
            client: { select: { id: true, clientName: true } },
          },
        },
      },
      orderBy: { nextDate: 'asc' },
    })

    return NextResponse.json({ schedules })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/billing/recurring — Create a recurring schedule for an invoice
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

    const body = await req.json()
    const { invoiceId, interval, nextDate } = body

    if (!invoiceId || !interval || !nextDate) {
      return NextResponse.json({ error: 'invoiceId, interval, and nextDate are required' }, { status: 400 })
    }

    const validIntervals = ['weekly', 'monthly', 'quarterly', 'yearly']
    if (!validIntervals.includes(interval)) {
      return NextResponse.json({ error: `interval must be one of: ${validIntervals.join(', ')}` }, { status: 400 })
    }

    // Verify invoice exists
    const invoice = await db.invoice.findUnique({ where: { id: invoiceId } })
    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // Check if recurring schedule already exists for this invoice
    const existing = await db.recurringInvoice.findUnique({ where: { invoiceId } })
    if (existing) {
      return NextResponse.json({ error: 'Recurring schedule already exists for this invoice' }, { status: 409 })
    }

    const schedule = await db.recurringInvoice.create({
      data: {
        invoiceId,
        interval,
        nextDate: new Date(nextDate),
        active: true,
      },
      include: {
        invoice: {
          select: { id: true, invoiceNumber: true, grandTotal: true },
        },
      },
    })

    return NextResponse.json({ schedule }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/billing/recurring — Toggle active/inactive or update schedule
export async function PUT(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { id, active, interval, nextDate } = body

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 })
    }

    const existing = await db.recurringInvoice.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Recurring schedule not found' }, { status: 404 })
    }

    const schedule = await db.recurringInvoice.update({
      where: { id },
      data: {
        ...(active !== undefined && { active }),
        ...(interval !== undefined && { interval }),
        ...(nextDate !== undefined && { nextDate: new Date(nextDate) }),
      },
      include: {
        invoice: {
          select: { id: true, invoiceNumber: true, grandTotal: true },
        },
      },
    })

    return NextResponse.json({ schedule })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
