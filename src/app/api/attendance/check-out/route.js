import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

const REQUIRED_HOURS = 9 // Official workday: 10am–7pm IST (9 hours, includes 1h of breaks)
const HALF_DAY_MIN_HOURS = 4 // Below this counts as half-day

function getTodayIST() {
  const now = new Date()
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  ist.setHours(0, 0, 0, 0)
  return ist
}

// POST /api/attendance/check-out
export async function POST() {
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

    if (!attendance || !attendance.checkIn) {
      return NextResponse.json({ error: 'Not checked in today' }, { status: 400 })
    }

    if (attendance.checkOut) {
      return NextResponse.json({ attendance, message: 'Already checked out' })
    }

    const checkOut = new Date()
    const totalHours = Math.round(((checkOut - new Date(attendance.checkIn)) / 3600000) * 100) / 100

    // Preserve ABSENT status (set at check-in if past 3 PM cutoff)
    let status
    if (attendance.status === 'ABSENT') {
      status = 'ABSENT'
    } else if (totalHours >= REQUIRED_HOURS) {
      status = 'PRESENT'
    } else if (totalHours >= HALF_DAY_MIN_HOURS) {
      status = 'HALF_DAY'
    } else {
      status = 'HALF_DAY'
    }

    const updated = await db.attendance.update({
      where: { id: attendance.id },
      data: { checkOut, totalHours, status },
    })

    return NextResponse.json({ attendance: updated })
  } catch (err) {
    console.error('Check-out error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
