import Pusher from 'pusher'

// Re-export the channel helpers so existing server imports of
// '@/lib/pusher' keep working. The actual strings live in pusherChannels.js
// (SDK-free) so client code can import them without bundling this server SDK.
export { TEAM_PRESENCE_CHANNEL, userNotificationChannel, EVENT_NEW_NOTIFICATION } from './pusherChannels'

// Server-side Pusher client. API routes use this to authorize channel
// subscriptions (/api/pusher/auth) and to trigger events (new notifications).
//
// This replaces the old self-hosted SSE streams (/api/presence/stream and
// /api/notifications/stream) which held a Vercel function instance open for
// the entire user session — that was burning ~620 GB-Hrs/month of Fluid
// Compute. Pusher runs the websockets on its own infrastructure, so the
// only function time we pay for is the brief auth handshake.
//
// Credentials come from env (.env locally, Vercel env settings in prod):
//   PUSHER_APP_ID, PUSHER_SECRET            — server only
//   NEXT_PUBLIC_PUSHER_KEY, NEXT_PUBLIC_PUSHER_CLUSTER — also used client-side

let pusher = null

export function getPusher() {
  if (pusher) return pusher
  const appId = process.env.PUSHER_APP_ID
  const key = process.env.NEXT_PUBLIC_PUSHER_KEY
  const secret = process.env.PUSHER_SECRET
  const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER
  if (!appId || !key || !secret || !cluster) {
    // Misconfigured env — return null so callers can no-op gracefully
    // instead of crashing the request that triggered the event.
    console.error('Pusher env vars missing — real-time events disabled')
    return null
  }
  pusher = new Pusher({ appId, key, secret, cluster, useTLS: true })
  return pusher
}

// Fire-and-forget event trigger. Never throws — a Pusher outage must not
// break the underlying action (e.g. createNotification still writes the
// DB row even if the realtime push fails).
export async function triggerPusher(channel, event, payload) {
  try {
    const p = getPusher()
    if (!p) return
    await p.trigger(channel, event, payload)
  } catch (err) {
    console.error('Pusher trigger failed:', err?.message || err)
  }
}
