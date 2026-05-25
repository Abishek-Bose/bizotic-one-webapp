import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

const STATUSES = ['OPEN', 'PENDING', 'RESOLVED', 'CLOSED']
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH']

// PATCH /api/support-tickets/[id] — update status / priority / assignee.
// Admin / sub-admin only.
export async function PATCH(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.supportTicket.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })

    const body = await req.json().catch(() => ({}))
    const data = {}

    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      }
      data.status = body.status
      // Stamp resolvedAt when entering RESOLVED; clear it if reopened.
      if (body.status === 'RESOLVED' && existing.status !== 'RESOLVED') {
        data.resolvedAt = new Date()
      } else if (body.status !== 'RESOLVED' && existing.resolvedAt) {
        data.resolvedAt = null
      }
    }

    if (body.priority !== undefined) {
      if (!PRIORITIES.includes(body.priority)) {
        return NextResponse.json({ error: 'Invalid priority' }, { status: 400 })
      }
      data.priority = body.priority
    }

    if (body.assignedToId !== undefined) {
      data.assignedToId = body.assignedToId || null
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
    }

    const ticket = await db.supportTicket.update({
      where: { id },
      data,
      include: { assignedTo: { select: { id: true, name: true } } },
    })

    return NextResponse.json({ ticket })
  } catch (err) {
    console.error('PATCH /api/support-tickets/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/support-tickets/[id] — remove a ticket. Admin / sub-admin only.
export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.supportTicket.findUnique({ where: { id }, select: { id: true } })
    if (!existing) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })

    await db.supportTicket.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/support-tickets/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
