import prisma from '@/lib/prisma'
import { publish } from '@/lib/notificationEvents'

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
    const notif = await prisma.notification.create({
      data: { userId, type, title, message, link },
    })
    publish(userId, { event: 'notification', notification: notif })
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
    // Use createMany + fetch back to get IDs for publishing
    await prisma.notification.createMany({ data: notifications })
    // Publish a lightweight signal per user so each connected client refreshes.
    // We don't have the created rows here without another query, so just ping.
    const userIds = [...new Set(notifications.map(n => n.userId))]
    for (const userId of userIds) {
      publish(userId, { event: 'refresh' })
    }
  } catch (err) {
    console.error('Failed to create notifications:', err)
  }
}
