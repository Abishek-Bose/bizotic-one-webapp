// Server-side web push. Configures the web-push lib with our VAPID keys
// (lazily, only on first call so missing env vars don't blow up startup),
// dispatches push payloads, and prunes dead endpoints on 404/410.
//
// Used by createNotification (src/lib/notifications.js) to fan a fresh
// in-app notification out to every browser the user has subscribed from.
// Never throws — a push failure must not break the caller.
import webpush from 'web-push'
import prisma from '@/lib/prisma'

let configured = false
function ensureConfigured() {
  if (configured) return true
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT || 'mailto:support@bizotic.in'
  if (!publicKey || !privateKey) return false
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey)
    configured = true
    return true
  } catch (err) {
    console.error('[webPush] VAPID config failed:', err?.message || err)
    return false
  }
}

export function isPushConfigured() {
  return ensureConfigured()
}

// Send one push to one subscription. Returns { sent, gone } — `gone: true`
// means the push service returned 404/410, which is the canonical "this
// subscription is dead, delete it" signal.
async function sendOne(sub, payload) {
  if (!ensureConfigured()) return { sent: false, gone: false }
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 24 } // 24h — push services drop older messages
    )
    return { sent: true, gone: false }
  } catch (err) {
    const status = err?.statusCode
    if (status === 404 || status === 410) return { sent: false, gone: true }
    console.error('[webPush] send failed:', status, err?.message || err)
    return { sent: false, gone: false }
  }
}

// Send a push to every active subscription for the given user. Dead
// subscriptions are deleted as a side effect. Payload shape:
//   { title, body, link?, type? }
// The sw.js push handler reads these and calls showNotification + opens the
// `link` URL on notificationclick.
export async function pushToUser(userId, payload) {
  if (!ensureConfigured()) return { attempted: 0, sent: 0, pruned: 0 }

  let subs = []
  try {
    subs = await prisma.pushSubscription.findMany({
      where: { userId },
      select: { id: true, endpoint: true, p256dh: true, auth: true },
    })
  } catch (err) {
    console.error('[webPush] subscription lookup failed:', err?.message || err)
    return { attempted: 0, sent: 0, pruned: 0 }
  }
  if (subs.length === 0) return { attempted: 0, sent: 0, pruned: 0 }

  const results = await Promise.all(subs.map((sub) => sendOne(sub, payload)))
  const deadIds = subs.filter((_, i) => results[i].gone).map((s) => s.id)
  if (deadIds.length > 0) {
    await prisma.pushSubscription
      .deleteMany({ where: { id: { in: deadIds } } })
      .catch((err) => console.error('[webPush] prune failed:', err?.message || err))
  }

  return {
    attempted: subs.length,
    sent: results.filter((r) => r.sent).length,
    pruned: deadIds.length,
  }
}
