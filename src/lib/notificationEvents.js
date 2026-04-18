// In-memory pub/sub for server-sent notification events.
//
// Works within a single Node.js process. If the app is ever horizontally
// scaled across multiple instances, replace with Redis pub/sub or similar —
// otherwise a notification created on instance A won't reach a subscriber
// connected to instance B.

// Shared across hot-reloads in dev by attaching to globalThis.
const GLOBAL_KEY = '__bizoticNotificationSubscribers'
if (!globalThis[GLOBAL_KEY]) {
  globalThis[GLOBAL_KEY] = new Map() // userId -> Set<controller>
}

/** @type {Map<string, Set<ReadableStreamDefaultController>>} */
const subscribers = globalThis[GLOBAL_KEY]

export function subscribe(userId, controller) {
  if (!subscribers.has(userId)) subscribers.set(userId, new Set())
  subscribers.get(userId).add(controller)
}

export function unsubscribe(userId, controller) {
  const set = subscribers.get(userId)
  if (!set) return
  set.delete(controller)
  if (set.size === 0) subscribers.delete(userId)
}

export function publish(userId, payload) {
  const set = subscribers.get(userId)
  if (!set || set.size === 0) return
  const encoded = new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`)
  for (const controller of set) {
    try {
      controller.enqueue(encoded)
    } catch {
      // Controller is closed; drop it
      set.delete(controller)
    }
  }
  if (set.size === 0) subscribers.delete(userId)
}
