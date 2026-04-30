import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

const ALLOWED_ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'SYNC', 'IMPORT', 'REFRESH_NAMES', 'DEDUPE']
const ALLOWED_ENTITY_TYPES = [
  'GstFilingEntry',
  'GstSuspendEntry',
  'GstNoticeEntry',
  'GstRegistration',
  'GstCancel',
  'Form10',
]

// GET /api/gst-activity
//   ?search=&action=&entityType=&userId=&from=&to=&page=&limit=
//
// Admin-only. Returns paginated GstActivity rows ordered by createdAt desc.
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search') || ''
    const action = searchParams.get('action') || ''
    const entityType = searchParams.get('entityType') || ''
    const userId = searchParams.get('userId') || ''
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '30', 10)))

    const where = {}
    if (action && ALLOWED_ACTIONS.includes(action)) where.action = action
    if (entityType && ALLOWED_ENTITY_TYPES.includes(entityType)) where.entityType = entityType
    if (userId) where.userId = userId
    if (from || to) {
      where.createdAt = {}
      if (from) where.createdAt.gte = new Date(from)
      if (to) {
        // Treat `to` as inclusive end-of-day.
        const end = new Date(to)
        end.setHours(23, 59, 59, 999)
        where.createdAt.lte = end
      }
    }
    if (search) {
      where.OR = [
        { clientName:  { contains: search, mode: 'insensitive' } },
        { gstNo:       { contains: search, mode: 'insensitive' } },
        { entityLabel: { contains: search, mode: 'insensitive' } },
        { details:     { contains: search, mode: 'insensitive' } },
      ]
    }

    const [activities, total] = await Promise.all([
      prisma.gstActivity.findMany({
        where,
        include: { user: { select: { id: true, name: true, email: true, role: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.gstActivity.count({ where }),
    ])

    return NextResponse.json({
      activities,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  } catch (err) {
    console.error('GET /api/gst-activity error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
