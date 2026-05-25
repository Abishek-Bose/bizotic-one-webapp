import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { userHasPermission } from '@/lib/rbac'
const ALLOWED_STAGES = ['PROSPECTING', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'CLOSING', 'WON', 'LOST']
const ALLOWED_PIPELINES = ['SALES', 'MARKETING', 'EMAIL', 'CHATS', 'OPERATIONAL', 'OTHER']

// GET /api/deals — list with filters
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'deals.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const stage = searchParams.get('stage')
    const pipeline = searchParams.get('pipeline')
    const ownerId = searchParams.get('ownerId')
    const clientId = searchParams.get('clientId')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '15', 10)

    const where = {}

    // Non-admin scope: own deals only. Admin/sub-admin see everything and
    // can optionally filter by ownerId.
    if (!isAdmin(user)) {
      where.ownerId = user.id
    } else if (ownerId) {
      where.ownerId = ownerId
    }

    if (stage) where.stage = stage
    if (pipeline) where.pipeline = pipeline
    if (clientId) where.clientId = clientId
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { client: { clientName: { contains: search, mode: 'insensitive' } } },
      ]
    }

    // Sortable columns
    const sortBy = searchParams.get('sortBy')
    const sortDir = searchParams.get('sortDir') === 'desc' ? 'desc' : 'asc'
    const SORTABLE = ['name', 'value', 'expectedCloseDate', 'createdAt', 'stage']
    const orderBy = sortBy && SORTABLE.includes(sortBy) ? { [sortBy]: sortDir } : { createdAt: 'desc' }

    const [deals, total] = await Promise.all([
      db.deal.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, email: true } },
          client: { select: { id: true, clientName: true, clientShortCode: true } },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.deal.count({ where }),
    ])

    return NextResponse.json({ deals, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/deals error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/deals — create
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'deals.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const {
      name, value, stage, pipeline, pipelineOther, probability, tags,
      ownerId, clientId, expectedCloseDate, description,
    } = body

    if (!name || value === undefined || !ownerId || !clientId) {
      return NextResponse.json({ error: 'name, value, ownerId, and clientId are required' }, { status: 400 })
    }
    if (stage && !ALLOWED_STAGES.includes(stage)) {
      return NextResponse.json({ error: 'Invalid stage' }, { status: 400 })
    }
    if (pipeline && !ALLOWED_PIPELINES.includes(pipeline)) {
      return NextResponse.json({ error: 'Invalid pipeline' }, { status: 400 })
    }
    if (pipeline === 'OTHER' && !pipelineOther?.trim()) {
      return NextResponse.json({ error: 'pipelineOther is required when pipeline is OTHER' }, { status: 400 })
    }

    const isClosed = stage === 'WON' || stage === 'LOST'

    const deal = await db.deal.create({
      data: {
        name,
        value: parseFloat(value),
        stage: stage || 'PROSPECTING',
        pipeline: pipeline || 'SALES',
        pipelineOther: pipeline === 'OTHER' ? pipelineOther.trim() : null,
        probability: probability !== undefined ? parseInt(probability, 10) : 0,
        tags: tags || null,
        ownerId,
        clientId: clientId || null,
        expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
        description: description || null,
        closedAt: isClosed ? new Date() : null,
      },
      include: {
        owner: { select: { id: true, name: true } },
        client: { select: { id: true, clientName: true, clientShortCode: true } },
      },
    })

    await db.activity.create({
      data: {
        userId: user.id,
        dealId: deal.id,
        action: 'DEAL_CREATED',
        details: `Deal '${deal.name}' created in pipeline ${deal.pipeline === 'OTHER' ? deal.pipelineOther : deal.pipeline}`,
      },
    })

    return NextResponse.json({ deal }, { status: 201 })
  } catch (err) {
    console.error('POST /api/deals error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
