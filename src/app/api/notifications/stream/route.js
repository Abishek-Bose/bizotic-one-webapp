import { getAuthUser } from '@/lib/auth'
import { subscribe, unsubscribe } from '@/lib/notificationEvents'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Cap connection at 5 min — see /api/presence/stream for the rationale.
export const maxDuration = 300

// GET /api/notifications/stream — Server-Sent Events stream of new notifications
// for the current user. Connection stays open; clients reconnect automatically.
export async function GET(req) {
  const user = await getAuthUser()
  if (!user) {
    return new Response('Not authenticated', { status: 401 })
  }

  const encoder = new TextEncoder()
  let keepAlive
  let controllerRef

  const stream = new ReadableStream({
    start(controller) {
      controllerRef = controller
      subscribe(user.id, controller)
      // Initial comment so some proxies flush the stream
      controller.enqueue(encoder.encode(`: connected\n\n`))
      // Periodic keep-alive ping so intermediaries don't close idle connections
      keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`))
        } catch {
          clearInterval(keepAlive)
        }
      }, 25_000)
    },
    cancel() {
      if (keepAlive) clearInterval(keepAlive)
      if (controllerRef) unsubscribe(user.id, controllerRef)
    },
  })

  // Also clean up if the client aborts the request
  req.signal?.addEventListener('abort', () => {
    if (keepAlive) clearInterval(keepAlive)
    if (controllerRef) unsubscribe(user.id, controllerRef)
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
