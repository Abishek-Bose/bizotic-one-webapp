import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function POST() {
  try {
    const user = await getAuthUser()
    if (user?.id) {
      // Sprint 3: bump tokenVersion so the cookie we're about to delete (and
      // any twin cookies on other devices) stops being honoured by
      // getAuthUser even before its natural JWT expiry.
      await prisma.user.update({
        where: { id: user.id },
        data: { isOnline: false, tokenVersion: { increment: 1 } },
      })

      await prisma.timeLog.create({
        data: { userId: user.id, action: 'logout' },
      })

      // Auto check-out attendance
      try {
        const todayIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
        todayIST.setHours(0, 0, 0, 0)
        const attendance = await prisma.attendance.findUnique({
          where: { userId_date: { userId: user.id, date: todayIST } },
        })
        if (attendance && attendance.checkIn && !attendance.checkOut) {
          const checkOut = new Date()
          const totalHours = Math.round(((checkOut - new Date(attendance.checkIn)) / 3600000) * 100) / 100
          await prisma.attendance.update({
            where: { id: attendance.id },
            data: { checkOut, totalHours, status: totalHours < 4 ? 'HALF_DAY' : 'PRESENT' },
          })
        }
      } catch { /* ignore */ }
    }
  } catch {
    // ignore — user might already be invalid
  }

  const response = NextResponse.json({ success: true })
  response.cookies.delete('token')
  return response
}
