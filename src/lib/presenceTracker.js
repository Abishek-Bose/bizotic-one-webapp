// In-memory presence tracker. Counts how many active SSE connections each
// user has open right now. Connection lifecycle is the source of truth for
// online/offline — when a user has 0 connections, they're offline.
//
// Why not Redis? For single-Node deployments this is enough. For multi-instance
// deployments, swap this map for Postgres LISTEN/NOTIFY (Neon supports it) or
// Redis pub/sub. The exported API is intentionally narrow so the swap is local.
//
// Attached to globalThis so dev hot-reloads don't reset the counts mid-session.

const GLOBAL_KEY = '__bizoticPresenceConnections'
if (!globalThis[GLOBAL_KEY]) {
  globalThis[GLOBAL_KEY] = new Map() // userId -> active connection count
}

/** @type {Map<string, number>} */
const counts = globalThis[GLOBAL_KEY]

/**
 * Register that a new SSE connection just opened for `userId`.
 * @returns {boolean} true if this is the user's first active connection
 *   (caller should mark them online in the DB and broadcast presence).
 */
export function addPresence(userId) {
  const next = (counts.get(userId) || 0) + 1
  counts.set(userId, next)
  return next === 1
}

/**
 * Register that an SSE connection just closed for `userId`.
 * @returns {boolean} true if this was the user's last connection
 *   (caller should mark them offline in the DB and broadcast presence).
 */
export function removePresence(userId) {
  const current = counts.get(userId) || 0
  if (current <= 1) {
    counts.delete(userId)
    return true
  }
  counts.set(userId, current - 1)
  return false
}

/** Snapshot of every userId with at least one open connection. */
export function getActiveUserIds() {
  return Array.from(counts.keys())
}
