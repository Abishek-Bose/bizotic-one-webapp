import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { createNotification } from '@/lib/notifications'
import { reportsLink } from '@/lib/notificationLinks'

async function canAccess(user, report) {
  if (!report) return false
  if (isAdmin(user) || user.role === 'bdm') return true
  if (report.userId === user.id) return true
  if (report.recipientId === user.id) return true
  return false
}

// GET /api/reports/[id]/comments
export async function GET(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const report = await prisma.dailyReport.findUnique({ where: { id }, select: { id: true, userId: true, recipientId: true } })
  if (!(await canAccess(user, report))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const comments = await prisma.reportComment.findMany({
    where: { reportId: id },
    orderBy: { createdAt: 'asc' },
    include: { user: { select: { id: true, name: true, profilePicture: true, role: true } } },
  })
  return NextResponse.json({ comments })
}

// POST /api/reports/[id]/comments
export async function POST(req, { params }) {
  try {
    const { id } = await params
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { body } = await req.json()
    if (!body || !body.trim()) {
      return NextResponse.json({ error: 'Comment body is required' }, { status: 400 })
    }

    const report = await prisma.dailyReport.findUnique({
      where: { id },
      select: {
        id: true, userId: true, recipientId: true, title: true,
        user: { select: { role: true } },
        recipient: { select: { role: true } },
      },
    })
    if (!(await canAccess(user, report))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const comment = await prisma.reportComment.create({
      data: { reportId: id, userId: user.id, body: body.trim() },
      include: { user: { select: { id: true, name: true, profilePicture: true, role: true } } },
    })

    // Notify the other party. If commenter is the report author, the
    // recipient (reviewer) gets the notification — for them the report
    // sits in their inbox. Otherwise the author gets notified — for
    // them the report sits in their sent folder.
    const commenterIsAuthor = user.id === report.userId
    const notifyId = commenterIsAuthor ? report.recipientId : report.userId
    const notifyRole = commenterIsAuthor ? report.recipient?.role : report.user?.role
    const box = commenterIsAuthor ? 'inbox' : 'sent'
    if (notifyId) {
      await createNotification({
        userId: notifyId,
        type: 'DAILY_REPORT',
        title: 'New comment on report',
        message: `${user.name} commented on "${report.title}"`,
        link: reportsLink(notifyRole, box, report.id),
      })
    }

    return NextResponse.json({ comment }, { status: 201 })
  } catch (err) {
    console.error('Create comment error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
