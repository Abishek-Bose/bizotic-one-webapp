import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { createNotification } from '@/lib/notifications'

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

    const report = await prisma.dailyReport.findUnique({ where: { id }, select: { id: true, userId: true, recipientId: true, title: true } })
    if (!(await canAccess(user, report))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const comment = await prisma.reportComment.create({
      data: { reportId: id, userId: user.id, body: body.trim() },
      include: { user: { select: { id: true, name: true, profilePicture: true, role: true } } },
    })

    // Notify the other party (author or recipient)
    const notifyId = user.id === report.userId ? report.recipientId : report.userId
    if (notifyId) {
      await createNotification({
        userId: notifyId,
        type: 'DAILY_REPORT',
        title: 'New comment on report',
        message: `${user.name} commented on "${report.title}"`,
        link: `/reports`,
      })
    }

    return NextResponse.json({ comment }, { status: 201 })
  } catch (err) {
    console.error('Create comment error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
