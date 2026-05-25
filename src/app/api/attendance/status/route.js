import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

function getTodayIST() {
  const now = new Date()
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  ist.setHours(0, 0, 0, 0)
  return ist
}

// GET /api/attendance/status — Today's attendance for current user
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const today = getTodayIST()

    const attendance = await db.attendance.findUnique({
      where: { userId_date: { userId: user.id, date: today } },
    })

    return NextResponse.json({ attendance: attendance || null })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
