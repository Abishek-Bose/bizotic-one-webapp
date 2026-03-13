import prisma from '@/lib/prisma'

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
    await prisma.notification.create({
      data: { userId, type, title, message, link },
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
    await prisma.notification.createMany({
      data: notifications,
    })
  } catch (err) {
    console.error('Failed to create notifications:', err)
  }
}
