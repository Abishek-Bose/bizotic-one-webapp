'use client'

import Pusher from 'pusher-js'

// Singleton pusher-js client for the browser. Pusher recommends exactly one
// websocket connection per page — this shares it across every component
// that needs realtime (ActiveMembers presence, NotificationBell).
//
// Subscriptions to presence/private channels hit /api/pusher/auth, which
// verifies the session cookie before handing back a signed token.

let client = null

export function getPusherClient() {
  if (typeof window === 'undefined') return null
  if (client) return client

  const key = process.env.NEXT_PUBLIC_PUSHER_KEY
  const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER
  if (!key || !cluster) {
    console.error('Pusher client env vars missing — realtime disabled')
    return null
  }

  client = new Pusher(key, {
    cluster,
    authEndpoint: '/api/pusher/auth',
    // Auth POST must carry the session cookie so /api/pusher/auth can
    // identify the user. same-origin fetch sends it by default, but be
    // explicit since pusher-js uses its own transport.
    auth: { headers: {} },
  })
  return client
}
