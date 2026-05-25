import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

export async function GET() {
  try {
    const currentUser = await getAuthUser()
    if (!currentUser?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const db = forOrg(currentUser.organizationId)

    const where = { isDeleted: false, isActive: true, id: { not: currentUser.id } }

    const users = await db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        role: true,
        profilePicture: true,
        isOnline: true,
        lastSeen: true,
      },
      orderBy: [
        { isOnline: 'desc' },
        { lastSeen: 'desc' },
        { name: 'asc' },
      ],
    })

    return NextResponse.json({ users })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
