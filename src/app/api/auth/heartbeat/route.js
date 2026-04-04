import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

function getTodayIST() {
  const now = new Date()
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  ist.setHours(0, 0, 0, 0)
  return ist
}

export async function POST() {
  try {
    const user = await getAuthUser()
    if (!user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true, lastSeen: new Date() },
    })

    // Mark users as offline if they haven't sent a heartbeat in 3 minutes
    const threshold = new Date(Date.now() - 3 * 60 * 1000)
    const staleUsers = await prisma.user.findMany({
      where: { isOnline: true, lastSeen: { lt: threshold } },
      select: { id: true, lastSeen: true },
    })

    if (staleUsers.length > 0) {
      // Mark them offline
      await prisma.user.updateMany({
        where: { id: { in: staleUsers.map(u => u.id) } },
        data: { isOnline: false },
      })

      // Auto-checkout attendance for stale users using their lastSeen time
      const today = getTodayIST()
      for (const staleUser of staleUsers) {
        try {
          const attendance = await prisma.attendance.findUnique({
            where: { userId_date: { userId: staleUser.id, date: today } },
          })
          if (attendance && attendance.checkIn && !attendance.checkOut) {
            const checkOut = staleUser.lastSeen || new Date()
            const totalHours = Math.round(((checkOut - new Date(attendance.checkIn)) / 3600000) * 100) / 100
            await prisma.attendance.update({
              where: { id: attendance.id },
              data: {
                checkOut,
                totalHours: Math.max(0, totalHours),
                status: totalHours < 4 ? 'HALF_DAY' : 'PRESENT',
                notes: 'Auto checkout (inactive)',
              },
            })
          }
        } catch { /* ignore individual failures */ }
      }

      // Close any attendance records still open from previous days (e.g. midnight crossover)
      try {
        const openOldRecords = await prisma.attendance.findMany({
          where: {
            checkIn: { not: null },
            checkOut: null,
            date: { lt: today },
          },
          include: { user: { select: { lastSeen: true } } },
        })
        for (const record of openOldRecords) {
          // Use 7 PM (office closing) of that day as checkout, or lastSeen if earlier
          const recordDate = new Date(record.date)
          const officeClose = new Date(recordDate)
          officeClose.setHours(19, 0, 0, 0) // 7 PM

          const lastSeen = record.user?.lastSeen
          const checkOut = lastSeen && lastSeen < officeClose ? lastSeen : officeClose

          const totalHours = Math.round(((checkOut - new Date(record.checkIn)) / 3600000) * 100) / 100
          await prisma.attendance.update({
            where: { id: record.id },
            data: {
              checkOut,
              totalHours: Math.max(0, totalHours),
              status: totalHours < 4 ? 'HALF_DAY' : 'PRESENT',
              notes: 'Auto checkout (end of day)',
            },
          })
        }
      } catch { /* ignore */ }
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
