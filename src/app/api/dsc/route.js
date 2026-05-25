import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'

const VALID_STATUS = new Set(['RENEWAL', 'NOT_RENEWAL'])

// GET /api/dsc — list entries (creator-scoped for non-admins)
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'dsc.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const where = {}
    if (status && VALID_STATUS.has(status)) where.status = status
    if (search) {
      where.client = { clientName: { contains: search, mode: 'insensitive' } }
    }
    if (!isAdmin(user)) where.createdById = user.id

    const [entries, total] = await Promise.all([
      db.dscEntry.findMany({
        where,
        include: {
          client: { select: { id: true, clientName: true, clientShortCode: true } },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.dscEntry.count({ where }),
    ])

    return NextResponse.json({
      entries,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (err) {
    console.error('[dsc] GET error', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/dsc — create a new DSC entry
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'dsc.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { clientId, type, dscClass, startingDate, validity, status } = body

    if (!clientId) return NextResponse.json({ error: 'clientId is required' }, { status: 400 })

    const client = await db.client.findUnique({ where: { id: clientId } })
    if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })

    const finalStatus = VALID_STATUS.has(status) ? status : 'RENEWAL'

    const entry = await db.dscEntry.create({
      data: {
        clientId,
        createdById: user.id,
        type: type?.trim() || null,
        dscClass: dscClass?.trim() || null,
        startingDate: startingDate ? new Date(startingDate) : null,
        validity: validity ? new Date(validity) : null,
        status: finalStatus,
      },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        createdBy: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ entry }, { status: 201 })
  } catch (err) {
    console.error('[dsc] POST error', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
