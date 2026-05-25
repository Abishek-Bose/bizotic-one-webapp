import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/login-history — Paginated login history (admin only)
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const skip = (page - 1) * limit

    const where = {}
    if (search) {
      where.user = {
        name: { contains: search, mode: 'insensitive' },
      }
    }

    const [loginHistory, total] = await Promise.all([
      db.loginHistory.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, profilePicture: true, role: true } },
        },
        orderBy: { loginAt: 'desc' },
        skip,
        take: limit,
      }),
      db.loginHistory.count({ where }),
    ])

    return NextResponse.json({
      loginHistory,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    })
  } catch (err) {
    console.error('Login history GET error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
