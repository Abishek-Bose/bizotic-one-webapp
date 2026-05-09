import { getAuthUser } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { addPresence, removePresence, getActiveUserIds } from '@/lib/presenceTracker'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Cap each SSE connection at 5 min so the function instance gets released
// even if the client keeps the tab open all day. EventSource auto-reconnects
// silently — net UX is unchanged but Vercel Fluid Compute GB-hrs are bounded.
export const maxDuration = 300

const KEEPALIVE_MS = 25_000   // ping + lastSeen bump cadence
const STALE_OFFLINE_MS = 5 * 60 * 1000 // 5 min — for self-healing sweep

// GET /api/presence/stream — long-lived SSE stream that doubles as the user's
// presence heartbeat. Open = online, close = offline. The connection itself is
// the source of truth, so a frozen tab on a sleeping laptop drops naturally
// when its TCP socket dies (much faster and more accurate than polling).
//
// On stream open we also sweep stale online flags — anyone marked online but
// without a live tracked connection AND without a recent lastSeen gets cleared.
// Covers server restarts that wipe the in-memory connection map.
export async function GET(req) {
  const user = await getAuthUser()
  if (!user) {
    return new Response('Not authenticated', { status: 401 })
  }

  const encoder = new TextEncoder()
  let keepAlive
  let controllerRef
  let cleaned = false

  async function cleanup() {
    if (cleaned) return
    cleaned = true
    if (keepAlive) clearInterval(keepAlive)
    const wasLast = removePresence(user.id)
    if (wasLast) {
      await prisma.user.update({
        where: { id: user.id },
        data: { isOnline: false, lastSeen: new Date() },
      }).catch(() => {})
    }
  }

  const stream = new ReadableStream({
    async start(controller) {
      controllerRef = controller
      const isFirst = addPresence(user.id)

      // Mark online immediately. Even if not the first connection, refresh
      // lastSeen so the self-healing sweep doesn't accidentally clear us.
      await prisma.user.update({
        where: { id: user.id },
        data: { isOnline: true, lastSeen: new Date() },
      }).catch(() => {})

      // Self-healing sweep: anyone in the DB marked online but with no
      // tracked connection AND a stale lastSeen is a leftover from a server
      // restart (or a crash that skipped the cleanup handler). Reset them.
      // Only the first connection to arrive after a restart needs to do this.
      if (isFirst) {
        try {
          const active = getActiveUserIds()
          const staleThreshold = new Date(Date.now() - STALE_OFFLINE_MS)
          await prisma.user.updateMany({
            where: {
              isOnline: true,
              id: { notIn: active },
              OR: [{ lastSeen: null }, { lastSeen: { lt: staleThreshold } }],
            },
            data: { isOnline: false },
          })
        } catch { /* non-fatal */ }
      }

      controller.enqueue(encoder.encode(`: connected\n\n`))
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ event: 'presence-online' })}\n\n`))

      // Periodic keep-alive: pushes a comment so proxies don't idle-close,
      // and bumps lastSeen so the self-healing sweep treats us as fresh.
      keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`))
          prisma.user.update({
            where: { id: user.id },
            data: { lastSeen: new Date() },
          }).catch(() => {})
        } catch {
          clearInterval(keepAlive)
        }
      }, KEEPALIVE_MS)
    },
    async cancel() {
      await cleanup()
    },
  })

  // Belt and suspenders: client aborted (fetch cancelled, tab closed, network
  // dropped). Some runtimes fire abort instead of cancel.
  req.signal?.addEventListener('abort', () => {
    cleanup()
    try { controllerRef?.close() } catch {}
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
