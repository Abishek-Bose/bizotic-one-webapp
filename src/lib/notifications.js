import prisma from '@/lib/prisma'
import { triggerPusher } from '@/lib/pusher'
import { userNotificationChannel, EVENT_NEW_NOTIFICATION } from '@/lib/pusherChannels'
import { ADMIN_ROLES } from '@/lib/roles'

/**
 * Create a notification for a user
 * @param {Object} params
 * @param {string} params.userId  recipient
 * @param {string} [params.actorId]  user who triggered it (drives the avatar in the bell)
 * @param {string} params.type
 * @param {string} params.title
 * @param {string} params.message
 * @param {string} [params.link]
 */
export async function createNotification({ userId, actorId, type, title, message, link }) {
  try {
    // Notifications are tenant-scoped — stamp the recipient's organization so
    // org-scoped reads return them.
    const owner = await prisma.user.findUnique({
      where: { id: userId },
      select: { organizationId: true },
    })
    const notif = await prisma.notification.create({
      data: { userId, actorId: actorId || null, type, title, message, link, organizationId: owner?.organizationId ?? null },
    })
    // Fire the realtime push via Pusher. triggerPusher is fire-and-forget
    // and never throws, so a Pusher outage can't break notification
    // creation — the DB row is already written and the client's fallback
    // poll will pick it up.
    await triggerPusher(userNotificationChannel(userId), EVENT_NEW_NOTIFICATION, {
      id: notif.id,
    })
  } catch (err) {
    console.error('Failed to create notification:', err)
  }
}

/**
 * Notify multiple users at once
 * @param {Array<Object>} notifications - Array of notification objects
 */
export async function createNotifications(notifications) {
  try {
    // Stamp each notification with its recipient's organization.
    const userIdsToLookup = [...new Set(notifications.map(n => n.userId))]
    const owners = await prisma.user.findMany({
      where: { id: { in: userIdsToLookup } },
      select: { id: true, organizationId: true },
    })
    const orgByUser = Object.fromEntries(owners.map(u => [u.id, u.organizationId]))
    const data = notifications.map(n => ({ ...n, organizationId: n.organizationId ?? orgByUser[n.userId] ?? null }))
    await prisma.notification.createMany({ data })
    // One realtime ping per distinct user so each connected client
    // refreshes its list.
    const userIds = [...new Set(notifications.map(n => n.userId))]
    await Promise.all(
      userIds.map(userId =>
        triggerPusher(userNotificationChannel(userId), EVENT_NEW_NOTIFICATION, {}),
      ),
    )
  } catch (err) {
    console.error('Failed to create notifications:', err)
  }
}

/**
 * Fan out a notification to every active admin / sub-admin.
 * Used for "user did X" pings so the whole admin team sees actor + avatar.
 * Skips the actor themselves (no point notifying yourself of your own action).
 */
export async function notifyAdmins({ actorId, type, title, message, link }) {
  try {
    const admins = await prisma.user.findMany({
      where: {
        role: { in: ADMIN_ROLES },
        isActive: true,
        ...(actorId ? { id: { not: actorId } } : {}),
      },
      select: { id: true, organizationId: true },
    })
    if (admins.length === 0) return
    const data = admins.map(a => ({
      userId: a.id,
      actorId: actorId || null,
      type,
      title,
      message,
      link: link || null,
      organizationId: a.organizationId ?? null,
    }))
    await prisma.notification.createMany({ data })
    for (const a of admins) {
      triggerPusher(userNotificationChannel(a.id), EVENT_NEW_NOTIFICATION, {})
    }
  } catch (err) {
    console.error('Failed to notify admins:', err)
  }
}
