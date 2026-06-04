import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
// GET /api/clients/[id] â€” Get single client (Admin, BDM)
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'clients.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const client = await db.client.findUnique({
      where: { id },
      include: {
        bdm: { select: { id: true, name: true, email: true } },
        tasks: {
          orderBy: { createdAt: 'desc' },
          include: {
            teamLeader: { select: { id: true, name: true } }
          }
        },
        invoices: true,
        newInvoices: {
          orderBy: { invoiceDate: 'desc' },
          select: {
            id: true,
            invoiceNumber: true,
            documentType: true,
            status: true,
            grandTotal: true,
            invoiceDate: true,
          }
        },
        payments: {
          orderBy: { paidAt: 'desc' },
          select: {
            id: true,
            receiptNo: true,
            amount: true,
            mode: true,
            direction: true,
            paidAt: true,
          }
        },
        _count: { select: { tasks: true, invoices: true, newInvoices: true, payments: true } }
      }
    })

    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    // No per-owner ownership filter here: the clients.view permission gate
    // above is the sole authority for visibility, matching GET /api/clients
    // (the list). The old `!isAdmin && client.bdmId !== user.id → 403` check
    // was inconsistent with the list — every role can see every client in the
    // list, so a non-admin clicking a client they don't own would get a 403
    // and a silently-blank detail panel. Removed so the detail matches the list.

    return NextResponse.json({ client })
  } catch (err) {
    console.error('[GET /api/clients/[id]] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/clients/[id] â€” Update client (Admin only)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'clients.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()

    const existing = await db.client.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    // If changing short code, check uniqueness
    if (body.clientShortCode && body.clientShortCode !== existing.clientShortCode) {
      const duplicate = await db.client.findUnique({
        where: { clientShortCode: body.clientShortCode }
      })
      if (duplicate) {
        return NextResponse.json({ error: 'Client short code already exists' }, { status: 409 })
      }
    }

    // If changing BDM, verify the new BDM
    if (body.bdmId) {
      const bdm = await db.user.findUnique({ where: { id: body.bdmId } })
      if (!bdm || bdm.role !== 'bdm') {
        return NextResponse.json({ error: 'Invalid BDM user' }, { status: 400 })
      }
    }

    const client = await db.client.update({
      where: { id },
      data: {
        ...(body.clientName && { clientName: body.clientName }),
        ...(body.clientShortCode && { clientShortCode: body.clientShortCode }),
        ...(body.bdmId && { bdmId: body.bdmId }),
        ...(body.gstin !== undefined && { gstin: body.gstin || null }),
        ...(body.gstRegistrationType !== undefined && { gstRegistrationType: body.gstRegistrationType || null }),
        ...(body.state !== undefined && { state: body.state || null }),
        ...(body.email !== undefined && { email: body.email || null }),
        ...(body.phone !== undefined && { phone: body.phone || null }),
        ...(body.billingAddress !== undefined && { billingAddress: body.billingAddress || null }),
        ...(body.shippingAddress !== undefined && { shippingAddress: body.shippingAddress || null }),
        ...(body.creditLimit !== undefined && { creditLimit: body.creditLimit != null ? parseFloat(body.creditLimit) : null }),
        ...(body.openingBalance !== undefined && { openingBalance: parseFloat(body.openingBalance) || 0 }),
        ...(body.paymentTerms !== undefined && { paymentTerms: body.paymentTerms || null }),
        ...(body.customFields !== undefined && { customFields: body.customFields ?? null }),
      },
      include: {
        bdm: { select: { id: true, name: true, email: true } }
      }
    })

    return NextResponse.json({ client })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/clients/[id] â€” Delete client (Admin only)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'clients.delete'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const existing = await db.client.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    // Check if client has tasks before deleting
    const taskCount = await db.task.count({ where: { clientId: id } })
    if (taskCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete client with existing tasks. Remove tasks first.' },
        { status: 400 }
      )
    }

    await db.client.delete({ where: { id } })

    return NextResponse.json({ success: true, message: 'Client deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
