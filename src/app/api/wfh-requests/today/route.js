import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/wfh-requests/today
// Lists all APPROVED WFH requests covering the current (server-local) date.
// Any authenticated user may call — this is the team-visibility feature.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    // Today at 00:00 local — request must START on or before this and END on or after this.
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const requests = await db.wfhRequest.findMany({
      where: {
        status: 'APPROVED',
        startDate: { lte: today },
        endDate: { gte: today },
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true, employeeId: true, designation: true } },
      },
      orderBy: [{ startDate: 'asc' }, { user: { name: 'asc' } }],
    })

    return NextResponse.json({ requests, date: today.toISOString() })
  } catch (err) {
    console.error('GET /api/wfh-requests/today error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
