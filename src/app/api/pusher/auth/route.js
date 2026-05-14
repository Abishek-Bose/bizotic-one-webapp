import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { getPusher, userNotificationChannel, TEAM_PRESENCE_CHANNEL } from '@/lib/pusher'

// POST /api/pusher/auth — Pusher's client SDK calls this whenever a browser
// subscribes to a private or presence channel. We verify the session cookie,
// then hand back a signed token scoped to that user. This is the only
// function time Pusher costs us — a sub-second handshake once per session,
// versus the old SSE streams that stayed open for hours.
//
// Pusher sends socket_id + channel_name as a form-encoded body.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const pusher = getPusher()
    if (!pusher) return NextResponse.json({ error: 'Pusher not configured' }, { status: 503 })

    const body = await req.formData()
    const socketId = body.get('socket_id')
    const channel = body.get('channel_name')
    if (!socketId || !channel) {
      return NextResponse.json({ error: 'Missing socket_id or channel_name' }, { status: 400 })
    }

    // Presence channel — the whole team shares 'presence-team'. The
    // user_info we attach here is what every other client sees in the
    // roster, so it must be enough to render the ActiveMembers row.
    // The JWT only carries id/name/email/role, so we fetch the avatar +
    // employeeId from the DB (one indexed lookup, once per session).
    if (channel === TEAM_PRESENCE_CHANNEL) {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { name: true, role: true, profilePicture: true, employeeId: true },
      })
      // Bump lastSeen — subscribing to presence is a reliable "user is
      // active now" signal. Keeps the "last seen X ago" label on offline
      // rows meaningful now that the SSE stream no longer maintains it.
      // Fire-and-forget: a write failure must not block the handshake.
      prisma.user.update({
        where: { id: user.id },
        data: { lastSeen: new Date(), isOnline: true },
      }).catch(() => {})
      const authResponse = pusher.authorizeChannel(socketId, channel, {
        user_id: user.id,
        user_info: {
          name: dbUser?.name || user.name,
          role: dbUser?.role || user.role,
          profilePicture: dbUser?.profilePicture || null,
          employeeId: dbUser?.employeeId || null,
        },
      })
      return NextResponse.json(authResponse)
    }

    // Private notification channel — a user may only subscribe to their own.
    if (channel === userNotificationChannel(user.id)) {
      const authResponse = pusher.authorizeChannel(socketId, channel)
      return NextResponse.json(authResponse)
    }

    // Any other channel name — refuse. Stops a user from subscribing to
    // someone else's private notification channel.
    return NextResponse.json({ error: 'Forbidden channel' }, { status: 403 })
  } catch (err) {
    console.error('Pusher auth error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
