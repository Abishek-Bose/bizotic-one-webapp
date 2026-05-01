import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const AUTO_CHECKOUT_THRESHOLD_MS = 9 * 60 * 60 * 1000 // 9 hours
const HALF_DAY_MIN_HOURS = 4

// GET /api/cron/auto-checkout?key=<JWT_SECRET>
// Closes attendance rows for people who never explicitly checked out. Picks
// up rows with checkIn set, checkOut null, where the user has been offline
// for 9+ hours — i.e. they almost certainly went home. Uses the user's
// lastSeen timestamp as the checkout time so the totalHours math reflects
// the actual workday rather than "now − checkIn".
//
// Run from any external scheduler (Vercel Cron / AWS EventBridge / a tiny
// curl on a workstation crontab). Hourly is enough.
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url)
    if (searchParams.get('key') !== process.env.JWT_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const checkoutThreshold = new Date(Date.now() - AUTO_CHECKOUT_THRESHOLD_MS)
    const openRecords = await prisma.attendance.findMany({
      where: {
        checkIn: { not: null },
        checkOut: null,
        user: { isOnline: false, lastSeen: { lt: checkoutThreshold } },
      },
      include: { user: { select: { lastSeen: true } } },
    })

    let closed = 0
    for (const record of openRecords) {
      try {
        const lastSeen = record.user?.lastSeen
        if (!lastSeen) continue
        const checkOut = new Date(lastSeen)
        const totalHours = Math.round(
          ((checkOut - new Date(record.checkIn)) / 3600000) * 100,
        ) / 100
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
            notes: 'Auto checkout (offline 9+ hrs — forgot to sign out)',
          },
        })
        closed++
      } catch { /* ignore individual failures */ }
    }

    return NextResponse.json({ ok: true, closed, scanned: openRecords.length })
  } catch (err) {
    console.error('GET /api/cron/auto-checkout error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
