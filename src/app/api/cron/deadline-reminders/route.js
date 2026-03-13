import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { sendDeadlineReminderEmail } from '@/lib/email'

// GET /api/cron/deadline-reminders
// Call this daily via cron job, scheduler, or manually
// Sends reminders for tasks due within 2 days or overdue
export async function GET(req) {
  try {
    // Simple auth via secret key in query param
    const { searchParams } = new URL(req.url)
    const key = searchParams.get('key')

    if (key !== process.env.JWT_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const now = new Date()
    const twoDaysFromNow = new Date(now)
    twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2)

    // Find tasks that are not completed and have deadline within 2 days or overdue
    const tasks = await prisma.task.findMany({
      where: {
        status: { notIn: ['COMPLETED'] },
        deadline: { lte: twoDaysFromNow },
      },
      include: {
        client: { select: { clientName: true } },
        assignedBy: { select: { name: true, email: true } },
        teamLeader: { select: { name: true, email: true } },
      }
    })

    let sent = 0

    for (const task of tasks) {
      const deadline = new Date(task.deadline)
      const diffMs = deadline.getTime() - now.getTime()
      const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

      const taskInfo = {
        clientName: task.client?.clientName || '',
        category: task.category,
        description: task.description,
        deadline: task.deadline,
        assignedBy: task.assignedBy?.name || '',
        teamLeader: task.teamLeader?.name || '',
        status: task.status,
      }

      // Notify team leader
      if (task.teamLeader?.email) {
        await sendDeadlineReminderEmail({
          recipientEmail: task.teamLeader.email,
          recipientName: task.teamLeader.name,
          task: taskInfo,
          daysLeft,
        })
        sent++
      }

      // Notify BDM for overdue tasks
      if (daysLeft <= 0 && task.assignedBy?.email) {
        await sendDeadlineReminderEmail({
          recipientEmail: task.assignedBy.email,
          recipientName: task.assignedBy.name,
          task: taskInfo,
          daysLeft,
        })
        sent++
      }
    }

    return NextResponse.json({
      success: true,
      tasksFound: tasks.length,
      emailsSent: sent,
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
