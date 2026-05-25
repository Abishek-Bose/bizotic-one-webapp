import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/accounting-clients/[id]
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const client = await db.accountingClient.findUnique({
      where: { id },
      include: {
        gstDetail: true,
        gstFilings: { orderBy: { month: 'desc' }, take: 50 },
      },
    })

    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    return NextResponse.json({ client })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/accounting-clients/[id]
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

    const existing = await db.accountingClient.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    const client = await db.accountingClient.update({
      where: { id },
      data: {
        ...(body.clientName && { clientName: body.clientName }),
        ...(body.gstin !== undefined && { gstin: body.gstin || null }),
        ...(body.gstRegistrationType !== undefined && { gstRegistrationType: body.gstRegistrationType || null }),
        ...(body.state !== undefined && { state: body.state || null }),
        ...(body.email !== undefined && { email: body.email || null }),
        ...(body.phone !== undefined && { phone: body.phone || null }),
        ...(body.billingAddress !== undefined && { billingAddress: body.billingAddress || null }),
        ...(body.bdmId !== undefined && { bdmId: body.bdmId || null }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
      },
    })

    return NextResponse.json({ client })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/accounting-clients/[id]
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

    const existing = await db.accountingClient.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    // Check for GST filings
    const filingCount = await db.gstFilingEntry.count({ where: { accountingClientId: id } })
    if (filingCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete client with existing GST filings. Remove filings first.' },
        { status: 400 }
      )
    }

    // Delete GST detail first (cascade), then client
    await db.accountingClient.delete({ where: { id } })

    return NextResponse.json({ success: true, message: 'Client deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
