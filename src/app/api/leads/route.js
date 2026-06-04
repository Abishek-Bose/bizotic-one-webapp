import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { userHasPermission } from '@/lib/rbac'
import { notifyAdmins } from '@/lib/notifications'
const ALLOWED_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST']

// GET /api/leads — list with filters
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'leads.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const source = searchParams.get('source')
    const assignedToId = searchParams.get('assignedToId')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '15', 10)

    const where = {}

    // Non-admin scope: only leads assigned to me. Admin/sub-admin see all
    // and can optionally filter by assignedToId.
    if (!isAdmin(user)) {
      where.assignedToId = user.id
    } else if (assignedToId) {
      where.assignedToId = assignedToId
    }

    if (status) where.status = status
    if (source) where.source = source
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ]
    }

    const sortBy = searchParams.get('sortBy')
    const sortDir = searchParams.get('sortDir') === 'desc' ? 'desc' : 'asc'
    const SORTABLE = ['name', 'company', 'status', 'createdAt']
    const orderBy = sortBy && SORTABLE.includes(sortBy) ? { [sortBy]: sortDir } : { createdAt: 'desc' }

    const [leads, total] = await Promise.all([
      db.lead.findMany({
        where,
        include: {
          assignedTo: { select: { id: true, name: true } },
          convertedToClient: { select: { id: true, clientName: true, clientShortCode: true } },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.lead.count({ where }),
    ])

    return NextResponse.json({ leads, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/leads error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/leads — create (admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'leads.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { name, company, phone, email, district, state, status, source, notes, assignedToId, assignedAt } = body

    if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const lead = await db.lead.create({
      data: {
        name,
        company: company || null,
        phone: phone || null,
        email: email || null,
        district: district || null,
        state: state || null,
        status: status || 'NEW',
        source: source || null,
        notes: notes || null,
        assignedToId: assignedToId || null,
        assignedAt: assignedToId ? (assignedAt ? new Date(assignedAt) : new Date()) : null,
      },
      include: {
        assignedTo: { select: { id: true, name: true } },
      },
    })

    await db.activity.create({
      data: {
        userId: user.id,
        leadId: lead.id,
        action: 'LEAD_CREATED',
        details: `Lead '${lead.name}'${lead.company ? ` (${lead.company})` : ''} created`,
      },
    })

    await notifyAdmins({
      actorId: user.id,
      type: 'LEAD_CREATED',
      title: 'Captured a new lead',
      message: `New lead: "${lead.name}"`,
      link: `/app/leads/${lead.id}`,
    })

    return NextResponse.json({ lead }, { status: 201 })
  } catch (err) {
    console.error('POST /api/leads error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
