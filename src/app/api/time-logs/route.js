import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
export async function GET(req) {
  try {
    const currentUser = await getAuthUser()
    if (!currentUser?.id || !isAdmin(currentUser)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const db = forOrg(currentUser.organizationId)

    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')
    const date = searchParams.get('date') // YYYY-MM-DD

    const where = {}

    if (userId) {
      where.userId = userId
    }

    if (date) {
      const start = new Date(date + 'T00:00:00.000Z')
      const end = new Date(date + 'T23:59:59.999Z')
      where.timestamp = { gte: start, lte: end }
    }

    const logs = await db.timeLog.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true, profilePicture: true },
        },
      },
      orderBy: { timestamp: 'desc' },
      take: 500,
    })

    return NextResponse.json({ logs })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
