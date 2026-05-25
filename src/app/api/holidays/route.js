import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const ALLOWED_TYPES = ['GAZETTED', 'RESTRICTED', 'COMPANY', 'OPTIONAL']

export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const year = searchParams.get('year')
    const type = searchParams.get('type')
    const status = searchParams.get('status') // 'active' | 'inactive'
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const where = {}
    if (type && ALLOWED_TYPES.includes(type)) where.type = type
    if (status === 'active') where.isActive = true
    if (status === 'inactive') where.isActive = false
    if (year) {
      const y = parseInt(year, 10)
      if (!Number.isNaN(y)) {
        where.date = { gte: new Date(y, 0, 1), lt: new Date(y + 1, 0, 1) }
      }
    }
    if (search) {
      where.name = { contains: search, mode: 'insensitive' }
    }

    const [holidays, total] = await Promise.all([
      db.holiday.findMany({
        where,
        orderBy: { date: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.holiday.count({ where }),
    ])

    // Holidays change rarely (admin edits a few times a year). Cache 5
    // min in the browser; 1 hour at the CDN with stale-while-revalidate
    // up to a day so most users get an instant response without
    // invoking the function. Auth check above runs before the cache
    // header is set, so a logged-out user still gets a 401.
    return NextResponse.json(
      { holidays, total, page, limit, totalPages: Math.ceil(total / limit) },
      { headers: { 'Cache-Control': 'private, max-age=300, stale-while-revalidate=86400' } },
    )
  } catch (err) {
    console.error('GET /api/holidays error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { name, date, endDate, type, locations, isActive, notes } = body

    if (!name?.trim() || !date) {
      return NextResponse.json({ error: 'name and date are required' }, { status: 400 })
    }
    if (type && !ALLOWED_TYPES.includes(type)) {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
    }

    const holiday = await db.holiday.create({
      data: {
        name: name.trim(),
        date: new Date(date),
        endDate: endDate ? new Date(endDate) : null,
        type: type || 'GAZETTED',
        locations: Array.isArray(locations) ? locations.map(l => String(l).trim()).filter(Boolean) : [],
        isActive: isActive !== false,
        notes: notes?.trim() || null,
      },
    })

    return NextResponse.json({ holiday }, { status: 201 })
  } catch (err) {
    if (err?.code === 'P2002') {
      return NextResponse.json({ error: 'A holiday with this name and date already exists' }, { status: 409 })
    }
    console.error('POST /api/holidays error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
