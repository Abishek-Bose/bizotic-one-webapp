import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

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

    const today = getTodayIST()

    const attendance = await prisma.attendance.findUnique({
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
    const status = totalHours < 4 ? 'HALF_DAY' : 'PRESENT'

    const updated = await prisma.attendance.update({
      where: { id: attendance.id },
      data: { checkOut, totalHours, status },
    })

    return NextResponse.json({ attendance: updated })
  } catch (err) {
    console.error('Check-out error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
