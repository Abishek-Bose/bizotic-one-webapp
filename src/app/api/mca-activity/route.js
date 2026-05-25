import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

const ALLOWED_ACTIONS = ['CREATE', 'UPDATE', 'DELETE']
const ALLOWED_ENTITY_TYPES = [
  'CompanyIncorporation',
  'DirectorKyc',
  'AnnualFiling',
  'ChargeLoan',
  'ShareCapital',
  'LLP',
  'ClosureStrikeOff',
  'EventBased',
]

// GET /api/mca-activity
//   ?search=&action=&entityType=&userId=&from=&to=&page=&limit=
//
// Returns paginated McaActivity rows ordered by createdAt desc.
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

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
        const end = new Date(to)
        end.setHours(23, 59, 59, 999)
        where.createdAt.lte = end
      }
    }
    if (search) {
      where.OR = [
        { clientName:  { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
        { cin:         { contains: search, mode: 'insensitive' } },
        { mcaForm:     { contains: search, mode: 'insensitive' } },
        { entityLabel: { contains: search, mode: 'insensitive' } },
        { details:     { contains: search, mode: 'insensitive' } },
      ]
    }

    const [activities, total] = await Promise.all([
      db.mcaActivity.findMany({
        where,
        include: { user: { select: { id: true, name: true, email: true, role: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.mcaActivity.count({ where }),
    ])

    return NextResponse.json({
      activities,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  } catch (err) {
    console.error('GET /api/mca-activity error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
