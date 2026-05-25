import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

const VALID_TYPES = ['REMINDER', 'MEETING', 'TASK', 'OTHER']

// GET /api/calendar-events — list current user's events, optionally within [from, to]
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const where = { userId: user.id }
    if (from || to) {
      where.startAt = {}
      if (from) where.startAt.gte = new Date(from)
      if (to) where.startAt.lte = new Date(to)
    }

    const events = await db.calendarEvent.findMany({
      where,
      orderBy: { startAt: 'asc' },
    })
    return NextResponse.json({ events })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/calendar-events — create a new event for the current user
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { title, description, type, startAt, endAt, reminderMinutes } = body

    if (!title?.trim() || !startAt) {
      return NextResponse.json({ error: 'title and startAt are required' }, { status: 400 })
    }

    const normalizedType = VALID_TYPES.includes(type) ? type : 'REMINDER'

    const event = await db.calendarEvent.create({
      data: {
        userId: user.id,
        title: title.trim(),
        description: description?.trim() || null,
        type: normalizedType,
        startAt: new Date(startAt),
        endAt: endAt ? new Date(endAt) : null,
        reminderMinutes: Number.isFinite(Number(reminderMinutes)) ? Number(reminderMinutes) : 15,
      },
    })

    return NextResponse.json({ event }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
