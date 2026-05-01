import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

const OFFLINE_THRESHOLD_MS = 3 * 60 * 1000         // 3 minutes — presence only
// Auto-checkout safety net: only fire after a full workday's worth of silence.
// Lower thresholds (e.g. 3h) caused false positives when Chrome froze a
// minimized tab — the heartbeat stopped, lastSeen went stale, and an active
// user got auto-checked-out with only a few minutes logged. 9h matches the
// REQUIRED_HOURS workday in /api/attendance/check-out, so the safety net now
// only kicks in the next morning when someone genuinely forgot to sign out.
const AUTO_CHECKOUT_THRESHOLD_MS = 9 * 60 * 60 * 1000 // 9 hours
const HALF_DAY_MIN_HOURS = 4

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

    // Presence: mark users offline after 3 min of no heartbeat.
    const offlineThreshold = new Date(Date.now() - OFFLINE_THRESHOLD_MS)
    await prisma.user.updateMany({
      where: { isOnline: true, lastSeen: { lt: offlineThreshold } },
      data: { isOnline: false },
    })

    // Safety-net auto checkout: if a user has been offline for 3+ hours and
    // still has an open attendance record, use their lastSeen as the checkout
    // time. Covers cases where someone closed the browser without signing out.
    const checkoutThreshold = new Date(Date.now() - AUTO_CHECKOUT_THRESHOLD_MS)
    const openRecords = await prisma.attendance.findMany({
      where: {
        checkIn: { not: null },
        checkOut: null,
        user: { isOnline: false, lastSeen: { lt: checkoutThreshold } },
      },
      include: { user: { select: { lastSeen: true } } },
    })

    for (const record of openRecords) {
      try {
        const lastSeen = record.user?.lastSeen
        if (!lastSeen) continue
        const checkOut = new Date(lastSeen)
        const totalHours = Math.round(((checkOut - new Date(record.checkIn)) / 3600000) * 100) / 100
        const safeHours = Math.max(0, totalHours)
        const status = record.status === 'ABSENT'
          ? 'ABSENT'
          : safeHours >= HALF_DAY_MIN_HOURS ? 'PRESENT' : 'HALF_DAY'
        await prisma.attendance.update({
          where: { id: record.id },
          data: {
            checkOut,
            totalHours: safeHours,
            status,
            notes: 'Auto checkout (offline 3+ hrs — forgot to sign out)',
          },
        })
      } catch { /* ignore individual failures */ }
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
