import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

function getTodayIST() {
  const now = new Date()
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  ist.setHours(0, 0, 0, 0)
  return ist
}

// POST /api/attendance/check-in
export async function POST() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const today = getTodayIST()

    const existing = await prisma.attendance.findUnique({
      where: { userId_date: { userId: user.id, date: today } },
    })

    if (existing?.checkIn) {
      return NextResponse.json({ attendance: existing, message: 'Already checked in' })
    }

    const attendance = await prisma.attendance.upsert({
      where: { userId_date: { userId: user.id, date: today } },
      update: { checkIn: new Date(), status: 'PRESENT' },
      create: { userId: user.id, date: today, checkIn: new Date(), status: 'PRESENT' },
    })

    return NextResponse.json({ attendance }, { status: 201 })
  } catch (err) {
    console.error('Check-in error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
