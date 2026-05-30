import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// POST /api/push/subscribe — store the browser's PushSubscription so the
// server can fan future notifications out to this device. Idempotent via
// the unique index on endpoint (browser re-subscribe → upsert, not a
// duplicate row).
//
// Body shape mirrors the W3C PushSubscriptionJSON:
//   { endpoint: string, keys: { p256dh, auth }, userAgent? }
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const endpoint = typeof body.endpoint === 'string' ? body.endpoint : ''
  const p256dh = body?.keys?.p256dh
  const auth = body?.keys?.auth
  const userAgent = typeof body.userAgent === 'string' ? body.userAgent.slice(0, 240) : null

  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json({ error: 'Invalid subscription payload' }, { status: 400 })
  }

  await prisma.pushSubscription.upsert({
    where: { endpoint },
    create: { userId: user.id, endpoint, p256dh, auth, userAgent, lastUsedAt: new Date() },
    // If the same endpoint exists for another user (rare — same browser was
    // signed in as someone else before re-subscribing), reassign it. The
    // unique index would otherwise reject.
    update: { userId: user.id, p256dh, auth, userAgent, lastUsedAt: new Date() },
  })

  return NextResponse.json({ success: true })
}

// DELETE /api/push/subscribe?endpoint=<url> — caller-initiated unsubscribe.
// Scoped to the caller's own subscriptions; deleting someone else's row is
// silently ignored.
export async function DELETE(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const endpoint = searchParams.get('endpoint')
  if (!endpoint) return NextResponse.json({ error: 'endpoint required' }, { status: 400 })

  await prisma.pushSubscription.deleteMany({ where: { endpoint, userId: user.id } })
  return NextResponse.json({ success: true })
}

// GET /api/push/subscribe — does this user have any active subscriptions?
// Used by the settings toggle to render the right enabled/disabled state.
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const count = await prisma.pushSubscription.count({ where: { userId: user.id } })
  return NextResponse.json({ subscribed: count > 0, count })
}
