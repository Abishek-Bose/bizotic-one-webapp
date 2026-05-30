import prisma from '@/lib/prisma'
import { triggerPusher } from '@/lib/pusher'
import { userNotificationChannel, EVENT_NEW_NOTIFICATION } from '@/lib/pusherChannels'
import { pushToUser } from '@/lib/webPush'

/**
 * Create a notification for a user
 * @param {Object} params
 * @param {string} params.userId - The user to notify
 * @param {string} params.type - Notification type
 * @param {string} params.title - Short title
 * @param {string} params.message - Detailed message
 * @param {string} [params.link] - Optional link to navigate to
 */
export async function createNotification({ userId, type, title, message, link }) {
  try {
    // Notifications are tenant-scoped — stamp the recipient's organization so
    // org-scoped reads return them.
    const owner = await prisma.user.findUnique({
      where: { id: userId },
      select: { organizationId: true },
    })
    const notif = await prisma.notification.create({
      data: { userId, type, title, message, link, organizationId: owner?.organizationId ?? null },
    })
    // Fire the realtime push via Pusher. triggerPusher is fire-and-forget
    // and never throws, so a Pusher outage can't break notification
    // creation — the DB row is already written and the client's fallback
    // poll will pick it up. Replaces the old in-memory SSE pub/sub.
    await triggerPusher(userNotificationChannel(userId), EVENT_NEW_NOTIFICATION, {
      id: notif.id,
    })

    // Sprint 4 PR 5: fan out to any registered web push subscriptions so
    // the user gets a system notification even when the tab is closed.
    // pushToUser is non-throwing and self-prunes dead endpoints — failures
    // here never affect the in-app row that's already been written.
    pushToUser(userId, {
      title: title || 'Bizotic',
      body: message || '',
      link: link || '/',
      type: type || null,
    }).catch((err) => console.error('Failed to fan push:', err))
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
    // refreshes its list. The client just re-fetches on the event, so we
    // don't need the created rows here.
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
