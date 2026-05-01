import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

const OFFLINE_THRESHOLD_MS = 5 * 60 * 1000 // 5 min — generous so a missed
                                            // tick doesn't flap the dot.

// POST /api/auth/heartbeat
//
// Legacy endpoint. Presence is now driven by /api/presence/stream — the
// SSE connection lifecycle marks users online/offline in real time. This
// route is kept as a low-traffic fallback for clients that can't open
// EventSource (very old browsers / corporate proxies that block SSE) and
// as a manual "I'm here" ping. The auto-checkout safety net moved to
// /api/cron/auto-checkout, which an external scheduler should run hourly.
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

    // Sweep stale online flags. If presence-stream cleanup ran without
    // updating the DB (e.g. instance crash), this self-heals next time
    // anyone heartbeats.
    const offlineThreshold = new Date(Date.now() - OFFLINE_THRESHOLD_MS)
    await prisma.user.updateMany({
      where: { isOnline: true, lastSeen: { lt: offlineThreshold } },
      data: { isOnline: false },
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
