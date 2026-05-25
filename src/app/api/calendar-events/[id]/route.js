import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

const VALID_TYPES = ['REMINDER', 'MEETING', 'TASK', 'OTHER']

async function loadOwnEvent(db, id, userId) {
  const event = await db.calendarEvent.findUnique({ where: { id } })
  if (!event || event.userId !== userId) return null
  return event
}

// PUT /api/calendar-events/[id]
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await loadOwnEvent(db, id, user.id)
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await req.json()
    const data = {}
    if (body.title !== undefined) data.title = body.title.trim()
    if (body.description !== undefined) data.description = body.description?.trim() || null
    if (body.type !== undefined) data.type = VALID_TYPES.includes(body.type) ? body.type : existing.type
    if (body.startAt !== undefined) data.startAt = new Date(body.startAt)
    if (body.endAt !== undefined) data.endAt = body.endAt ? new Date(body.endAt) : null
    if (body.reminderMinutes !== undefined) {
      const n = Number(body.reminderMinutes)
      if (Number.isFinite(n)) data.reminderMinutes = n
    }
    if (body.notifiedAt !== undefined) {
      data.notifiedAt = body.notifiedAt ? new Date(body.notifiedAt) : null
    }

    const event = await db.calendarEvent.update({ where: { id }, data })
    return NextResponse.json({ event })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/calendar-events/[id]
export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await loadOwnEvent(db, id, user.id)
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await db.calendarEvent.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
