import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/profile-requests/my — Get own profile requests
export async function GET() {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(decoded.organizationId)

    const requests = await db.profileRequest.findMany({
      where: { userId: decoded.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
    })

    return NextResponse.json({ requests })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/profile-requests/my — Cancel own pending request
export async function DELETE() {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(decoded.organizationId)

    const pending = await db.profileRequest.findFirst({
      where: { userId: decoded.id, status: 'PENDING' }
    })

    if (!pending) {
      return NextResponse.json({ error: 'No pending request found' }, { status: 404 })
    }

    await db.profileRequest.delete({ where: { id: pending.id } })
    return NextResponse.json({ message: 'Request cancelled' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
