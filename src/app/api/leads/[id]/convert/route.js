import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
// POST /api/leads/[id]/convert
// Body: { clientShortCode, bdmId, billingAddress?, gstin?, state?, email?, phone? }
// Atomically: creates a Client, links lead.convertedToClientId, sets lead.status='CONVERTED'
export async function POST(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    // Convert mutates the lead AND creates a Client — require both permissions.
    if (!(await userHasPermission(user, 'leads.edit')) ||
        !(await userHasPermission(user, 'clients.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()
    const { clientShortCode, bdmId, billingAddress, gstin, state, email, phone } = body

    if (!clientShortCode || !bdmId) {
      return NextResponse.json({ error: 'clientShortCode and bdmId are required' }, { status: 400 })
    }

    const lead = await db.lead.findUnique({ where: { id } })
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    if (lead.status === 'CONVERTED') {
      return NextResponse.json({ error: 'Lead is already converted' }, { status: 400 })
    }

    // Check that the short code is unique
    const existing = await db.client.findUnique({ where: { clientShortCode } })
    if (existing) {
      return NextResponse.json({ error: 'A client with this short code already exists' }, { status: 400 })
    }

    // Validate BDM exists
    const bdm = await db.user.findUnique({ where: { id: bdmId } })
    if (!bdm) return NextResponse.json({ error: 'BDM user not found' }, { status: 400 })

    const result = await db.$transaction(async tx => {
      const client = await tx.client.create({
        data: {
          clientName: lead.company || lead.name,
          clientShortCode,
          bdmId,
          email: email || lead.email || null,
          phone: phone || lead.phone || null,
          billingAddress: billingAddress || null,
          gstin: gstin || null,
          state: state || null,
        },
      })

      const updatedLead = await tx.lead.update({
        where: { id },
        data: {
          status: 'CONVERTED',
          convertedToClientId: client.id,
          convertedAt: new Date(),
        },
        include: {
          convertedToClient: { select: { id: true, clientName: true, clientShortCode: true } },
        },
      })

      await tx.activity.create({
        data: {
          userId: user.id,
          leadId: updatedLead.id,
          action: 'LEAD_CONVERTED',
          details: `Lead '${updatedLead.name}' converted to client ${client.clientName} (${client.clientShortCode})`,
        },
      })

      return { client, lead: updatedLead }
    })

    return NextResponse.json(result, { status: 201 })
  } catch (err) {
    console.error('POST /api/leads/[id]/convert error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
