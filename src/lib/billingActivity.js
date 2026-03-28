import prisma from '@/lib/prisma'

/**
 * Log a billing-related activity to the Activity model.
 *
 * @param {string} action - e.g. 'INVOICE_CREATED', 'PAYMENT_RECORDED', 'INVOICE_CANCELLED'
 * @param {string} details - Human-readable description
 * @param {string} userId - The user who performed the action
 */
export async function logBillingActivity(action, details, userId) {
  try {
    await prisma.activity.create({
      data: {
        action,
        details,
        userId,
      },
    })
  } catch (err) {
    // Don't let logging failures break the main flow
    console.error('Failed to log billing activity:', err)
  }
}
