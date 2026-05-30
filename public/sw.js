// Bizotic One service worker.
// Strategy:
//   - /api/*            → always network, never cached (protects tenant data)
//   - navigations       → network-first, fall back to the cached offline page
//   - other GET assets  → stale-while-revalidate
//   - push events       → showNotification with the server-sent payload
//   - notificationclick → focus an existing tab on `link` or open a new one
// Bump CACHE_VERSION on each deploy to invalidate old caches.
const CACHE_VERSION = 'bizotic-v2-push'
const OFFLINE_URL = '/offline'
const PRECACHE = [OFFLINE_URL, '/icon-192.png', '/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  // Never cache API or cross-origin requests.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // Navigations: network-first with offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL).then((r) => r || Response.error()))
    )
    return
  }

  // Static assets: stale-while-revalidate.
  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(request)
      const network = fetch(request)
        .then((res) => {
          if (res && res.status === 200) cache.put(request, res.clone())
          return res
        })
        .catch(() => cached)
      return cached || network
    })
  )
})

// ── Web push (Sprint 4 PR 5) ────────────────────────────────────────────
//
// Server sends a JSON payload via /lib/webPush.js → web-push lib →
// browser push service → this push event. Payload shape:
//   { title, body, link?, type? }
// We accept a plain string body as a fallback in case the payload was
// sent without JSON encoding.

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { title: 'Bizotic', body: event.data?.text?.() || '' }
  }
  const title = payload.title || 'Bizotic'
  const options = {
    body: payload.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { link: payload.link || '/', type: payload.type || null },
    // Replace older notifications of the same type rather than stacking
    // (useful for "X is overdue" repeat alerts).
    tag: payload.type || undefined,
    renotify: true,
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = event.notification.data?.link || '/'
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      // If a tab is already open on our origin, focus it and navigate.
      for (const c of wins) {
        if (new URL(c.url).origin === self.location.origin && 'focus' in c) {
          c.navigate(target).catch(() => {})
          return c.focus()
        }
      }
      // Otherwise open a fresh tab.
      if (clients.openWindow) return clients.openWindow(target)
    })
  )
})
