import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { validatePhone, validateGstin, normalisePhone, normaliseGstin } from '@/lib/validation'
import { notifyAdmins } from '@/lib/notifications'
// GET /api/clients — List with role-aware scoping. Admin/sub-admin see every
// client; everyone else (BDM, team_leader, team_member) sees only the
// clients where they are the bdmId owner.
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    if (!(await userHasPermission(user, 'clients.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    // Picker mode is preserved for caller compatibility but no longer changes
    // scope — every viewer sees every client (subject to the clients.view
    // permission gate above).
    const picker = searchParams.get('picker') === 'true'
    void picker

    const where = {}

    // No per-role ownership filter: the clients.view permission alone decides
    // visibility, and every role in PERMISSION_CATALOG defaults grants it.
    // Removing the bdmId/task-based scoping fixes the "I created a client and
    // can't see it" bug for non-BDM creators (the POST handler only assigns
    // bdmId to user.id when user.role === 'bdm', so a team_leader / team_member
    // creating a client would land it with bdmId=null and the old scope hid
    // it from them).

    if (search) {
      where.OR = [
        { clientName: { contains: search, mode: 'insensitive' } },
        { clientShortCode: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ]
    }

    const [clients, total] = await Promise.all([
      db.client.findMany({
        where,
        include: {
          bdm: { select: { id: true, name: true, email: true } },
          _count: { select: { tasks: true, invoices: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.client.count({ where })
    ])

    // Compute live balance per client: openingBalance + invoiced - paid (PAYMENT_IN)
    const clientIds = clients.map(c => c.id)
    if (clientIds.length > 0) {
      const [invoiceTotals, paymentTotals] = await Promise.all([
        db.invoice.groupBy({
          by: ['clientId'],
          where: { clientId: { in: clientIds }, status: { not: 'CANCELLED' } },
          _sum: { grandTotal: true },
        }),
        db.payment.groupBy({
          by: ['clientId'],
          where: { clientId: { in: clientIds }, direction: 'PAYMENT_IN' },
          _sum: { amount: true },
        }),
      ])
      const invMap = Object.fromEntries(invoiceTotals.map(r => [r.clientId, r._sum.grandTotal || 0]))
      const payMap = Object.fromEntries(paymentTotals.map(r => [r.clientId, r._sum.amount || 0]))
      for (const c of clients) {
        const invoiced = invMap[c.id] || 0
        const paid = payMap[c.id] || 0
        c.balance = Math.round(((c.openingBalance || 0) + invoiced - paid) * 100) / 100
        c.invoicedTotal = Math.round(invoiced * 100) / 100
        c.paidTotal = Math.round(paid * 100) / 100
      }
    }

    return NextResponse.json({ clients, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/clients — Create client (Admin, BDM)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'clients.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { clientName } = body
    // BDMs always own the clients they create; other roles may leave bdmId unset
    const bdmId = user.role === 'bdm' ? user.id : (body.bdmId || null)

    if (!clientName) {
      return NextResponse.json({ error: 'clientName is required' }, { status: 400 })
    }

    // Validate phone + GSTIN formats (both optional). Server-side guard so
    // direct API calls can't bypass the AddClientForm checks.
    const phoneError = validatePhone(body.phone)
    if (phoneError) return NextResponse.json({ error: phoneError }, { status: 400 })
    const gstinError = validateGstin(body.gstin)
    if (gstinError) return NextResponse.json({ error: gstinError }, { status: 400 })

    // Auto-generate serial short code: C0001, C0002, ... (per organization)
    const lastClient = await db.client.findFirst({
      where: { clientShortCode: { startsWith: 'C' } },
      orderBy: { clientShortCode: 'desc' },
      select: { clientShortCode: true },
    })

    let nextNum = 1
    if (lastClient) {
      const num = parseInt(lastClient.clientShortCode.slice(1), 10)
      if (!isNaN(num)) nextNum = num + 1
    }
    const clientShortCode = `C${String(nextNum).padStart(4, '0')}`

    if (bdmId) {
      const bdm = await db.user.findUnique({ where: { id: bdmId } })
      if (!bdm || bdm.role !== 'bdm') {
        return NextResponse.json({ error: 'Invalid BDM user' }, { status: 400 })
      }
    }

    const client = await db.client.create({
      data: {
        clientName,
        clientShortCode,
        bdmId,
        ...(body.gstin != null && { gstin: normaliseGstin(body.gstin) || null }),
        ...(body.gstRegistrationType != null && { gstRegistrationType: body.gstRegistrationType }),
        ...(body.state != null && { state: body.state }),
        ...(body.email != null && { email: body.email }),
        ...(body.phone != null && { phone: normalisePhone(body.phone) || null }),
        ...(body.billingAddress != null && { billingAddress: body.billingAddress }),
        ...(body.shippingAddress != null && { shippingAddress: body.shippingAddress }),
        ...(body.creditLimit != null && { creditLimit: parseFloat(body.creditLimit) }),
        ...(body.openingBalance != null && { openingBalance: parseFloat(body.openingBalance) }),
        ...(body.paymentTerms != null && { paymentTerms: body.paymentTerms }),
        ...(body.customFields != null && { customFields: body.customFields }),
      },
      include: {
        bdm: { select: { id: true, name: true, email: true } }
      }
    })

    await notifyAdmins({
      actorId: user.id,
      type: 'CLIENT_CREATED',
      title: 'Created a new client',
      message: `Added "${client.clientName}" to the CRM`,
      link: `/app/clients/${client.id}`,
    })

    return NextResponse.json({ client }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
