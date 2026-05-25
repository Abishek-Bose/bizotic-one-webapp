import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const ALLOWED_RESULTS = ['ALLOWED', 'DENIED_LOCATION', 'BAD_PASSWORD', 'INACTIVE']

// GET /api/login-attempts — admin only. Surfaces the new LoginAttempt audit log
// (adds location-gate reasons and lat/lng that the older LoginHistory doesn't have).
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const result = searchParams.get('result')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '25', 10)

    const where = {}
    if (result && ALLOWED_RESULTS.includes(result)) where.result = result
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { ipAddress: { contains: search } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
      ]
    }

    const [attempts, total] = await Promise.all([
      db.loginAttempt.findMany({
        where,
        include: { user: { select: { id: true, name: true, role: true, employeeId: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.loginAttempt.count({ where }),
    ])

    return NextResponse.json({ attempts, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/login-attempts error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
