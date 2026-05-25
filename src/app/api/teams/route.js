import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/teams — List teams
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    const where = {}

    // Role-based filtering
    if (user.role === 'team_leader') {
      where.leaderId = user.id
    } else if (user.role === 'team_member') {
      where.members = { some: { id: user.id } }
    } else if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    if (search) {
      where.name = { contains: search }
    }

    const [teams, total] = await Promise.all([
      db.team.findMany({
        where,
        include: {
          leader: { select: { id: true, name: true, email: true, profilePicture: true } },
          _count: { select: { members: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.team.count({ where }),
    ])

    return NextResponse.json({ teams, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/teams — Create team (admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { name, description, leaderId } = await req.json()

    if (!name || !leaderId) {
      return NextResponse.json({ error: 'name and leaderId are required' }, { status: 400 })
    }

    // Check team name uniqueness
    const existing = await db.team.findUnique({ where: { name } })
    if (existing) {
      return NextResponse.json({ error: 'Team name already exists' }, { status: 409 })
    }

    // Validate leader
    const leader = await db.user.findUnique({ where: { id: leaderId } })
    if (!leader || leader.role !== 'team_leader') {
      return NextResponse.json({ error: 'Leader must be a user with team_leader role' }, { status: 400 })
    }

    // Create team and assign leader to it
    const team = await db.$transaction(async (tx) => {
      const newTeam = await tx.team.create({
        data: {
          name,
          description: description || null,
          leaderId,
        },
        include: {
          leader: { select: { id: true, name: true, email: true } },
          _count: { select: { members: true } },
        },
      })

      // Set the leader's teamId to this team
      await tx.user.update({
        where: { id: leaderId },
        data: { teamId: newTeam.id },
      })

      return newTeam
    })

    return NextResponse.json({ team }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
