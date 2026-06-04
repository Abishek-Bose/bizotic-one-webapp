import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { userHasPermission } from '@/lib/rbac'
import { notifyAdmins } from '@/lib/notifications'
const ALLOWED_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST']

export async function GET(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'leads.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const lead = await db.lead.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        convertedToClient: { select: { id: true, clientName: true, clientShortCode: true } },
      },
    })
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    // Non-admin users can only view leads assigned to them.
    if (!isAdmin(user) && lead.assignedToId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json({ lead })
  } catch (err) {
    console.error('GET /api/leads/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'leads.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()
    const existing = await db.lead.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    if (body.status && !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const data = {}
    if (body.name !== undefined) data.name = body.name
    if (body.company !== undefined) data.company = body.company || null
    if (body.phone !== undefined) data.phone = body.phone || null
    if (body.email !== undefined) data.email = body.email || null
    if (body.district !== undefined) data.district = body.district || null
    if (body.state !== undefined) data.state = body.state || null
    if (body.status !== undefined) data.status = body.status
    if (body.source !== undefined) data.source = body.source || null
    if (body.notes !== undefined) data.notes = body.notes || null
    if (body.assignedToId !== undefined) data.assignedToId = body.assignedToId || null
    if (body.assignedAt !== undefined) {
      data.assignedAt = body.assignedAt ? new Date(body.assignedAt) : null
    }
    // If assignment is being cleared and assignedAt wasn't explicitly set, clear it too
    if (body.assignedToId !== undefined && !body.assignedToId && body.assignedAt === undefined) {
      data.assignedAt = null
    }
    // If newly assigning and no assignedAt provided, default to now
    if (body.assignedToId && !existing.assignedToId && body.assignedAt === undefined) {
      data.assignedAt = new Date()
    }

    const lead = await db.lead.update({
      where: { id },
      data,
      include: {
        assignedTo: { select: { id: true, name: true } },
        convertedToClient: { select: { id: true, clientName: true, clientShortCode: true } },
      },
    })

    const statusChanged = data.status && data.status !== existing.status
    await db.activity.create({
      data: {
        userId: user.id,
        leadId: lead.id,
        action: statusChanged ? 'LEAD_STATUS_CHANGED' : 'LEAD_UPDATED',
        details: statusChanged
          ? `Lead '${lead.name}' status changed from ${existing.status} to ${data.status}`
          : `Lead '${lead.name}' updated`,
      },
    })

    if (statusChanged && data.status === 'CONVERTED') {
      await notifyAdmins({
        actorId: user.id,
        type: 'LEAD_CONVERTED',
        title: 'Converted a lead',
        message: `Converted "${lead.name}" into a client`,
        link: lead.convertedToClient?.id
          ? `/app/clients/${lead.convertedToClient.id}`
          : `/app/leads/${lead.id}`,
      })
    }

    return NextResponse.json({ lead })
  } catch (err) {
    console.error('PUT /api/leads/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'leads.delete'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.lead.findUnique({ where: { id }, select: { name: true } })
    if (!existing) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    await db.activity.updateMany({ where: { leadId: id }, data: { leadId: null } })
    await db.lead.delete({ where: { id } })

    await db.activity.create({
      data: {
        userId: user.id,
        action: 'LEAD_DELETED',
        details: `Lead '${existing.name}' deleted`,
      },
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/leads/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
