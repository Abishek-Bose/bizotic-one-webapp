import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { uploadToS3, getPublicUrl } from '@/lib/s3'
import { createNotification } from '@/lib/notifications'
import { reportsLink } from '@/lib/notificationLinks'
import { scrubReviewer, filterAuditEntries } from '@/lib/reportVisibility'

const ALLOWED_ROLES = ['team_leader', 'team_member', 'admin', 'sub-admin', 'bdm']
const SUBMIT_ROLES = ['team_leader', 'team_member', 'bdm']

// Resolve who a given user reports to (returns recipient userId or null).
async function resolveRecipient(user) {
  if (user.role === 'team_member' && user.teamId) {
    const team = await prisma.team.findUnique({ where: { id: user.teamId } })
    if (team?.leaderId) return team.leaderId
  }
  if (user.role === 'team_leader') {
    const u = await prisma.user.findUnique({ where: { id: user.id }, select: { bdmId: true } })
    if (u?.bdmId) return u.bdmId
  }
  if (user.role === 'bdm') {
    const u = await prisma.user.findUnique({ where: { id: user.id }, select: { adminId: true } })
    if (u?.adminId) return u.adminId
  }
  // Fallback: any active admin
  const admin = await prisma.user.findFirst({
    where: { role: { in: ['admin', 'sub-admin'] }, isActive: true, isDeleted: false },
    select: { id: true },
  })
  return admin?.id || null
}

// GET /api/reports
//  ?for=me      → inbox view (reports sent to me)
//  ?box=sent    → reports I authored
//  default      → scoped feed per role
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    // Anyone with at least one of the report view permissions can hit this
    // endpoint; the existing role-based scoping below decides which rows
    // they actually see (own / team / all).
    if (!(await userHasPermission(user, 'reports.view_own')) &&
        !(await userHasPermission(user, 'reports.view_team')) &&
        !(await userHasPermission(user, 'reports.view_all'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const box = searchParams.get('box') // 'inbox' | 'sent' | undefined
    const statusFilter = searchParams.get('status')
    const skip = (page - 1) * limit

    let where = {}

    if (box === 'inbox') {
      where.recipientId = user.id
    } else if (box === 'sent') {
      where.userId = user.id
    } else if (user.role === 'team_member') {
      where.userId = user.id
    } else if (user.role === 'team_leader') {
      const teams = await prisma.team.findMany({
        where: { leaderId: user.id },
        include: { members: { select: { id: true } } },
      })
      const memberIds = teams.flatMap(t => t.members.map(m => m.id))
      memberIds.push(user.id)
      where.OR = [{ userId: { in: memberIds } }, { recipientId: user.id }]
    }
    // admin & bdm default: see everything

    if (statusFilter) where.status = statusFilter

    const [reports, total] = await Promise.all([
      prisma.dailyReport.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, employeeId: true, profilePicture: true, role: true } },
          recipient: { select: { id: true, name: true, role: true } },
          reviewedBy: { select: { id: true, name: true } },
          auditEntries: {
            orderBy: { createdAt: 'asc' },
            include: { actor: { select: { id: true, name: true, role: true } } },
          },
          _count: { select: { comments: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.dailyReport.count({ where }),
    ])

    reports.forEach(r => {
      r.auditEntries = filterAuditEntries(user, r, r.auditEntries)
      scrubReviewer(user, r)
    })
    return NextResponse.json({ reports, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('Get reports error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/reports
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'reports.submit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await req.formData()
    const title = formData.get('title')
    const description = formData.get('description')
    const screenshot = formData.get('screenshot')
    const reportDateRaw = formData.get('reportDate')
    const minutesSpentRaw = formData.get('minutesSpent')
    const recipientIdOverride = formData.get('recipientId') // optional

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 })
    }

    const reportDate = reportDateRaw ? new Date(reportDateRaw) : new Date()
    const minutesSpent = minutesSpentRaw ? parseInt(minutesSpentRaw, 10) : null
    if (minutesSpent !== null && (isNaN(minutesSpent) || minutesSpent < 0)) {
      return NextResponse.json({ error: 'Invalid minutesSpent' }, { status: 400 })
    }

    const recipientId = recipientIdOverride || (await resolveRecipient(user))

    let screenshotUrl = null
    let screenshotId = null
    if (screenshot && screenshot.size > 0) {
      const bytes = await screenshot.arrayBuffer()
      const buffer = Buffer.from(bytes)
      const key = `reports/${user.id}/report_${Date.now()}`
      await uploadToS3(buffer, key, screenshot.type || 'image/png')
      screenshotUrl = getPublicUrl(key)
      screenshotId = key
    }

    const report = await prisma.dailyReport.create({
      data: {
        userId: user.id,
        recipientId,
        reportDate,
        minutesSpent,
        status: 'PENDING',
        title,
        description,
        screenshotUrl,
        screenshotId,
      },
      include: {
        user: { select: { id: true, name: true, email: true, employeeId: true, profilePicture: true, role: true } },
        recipient: { select: { id: true, name: true, role: true } },
        reviewedBy: { select: { id: true, name: true } },
        _count: { select: { comments: true } },
      },
    })

    // Audit trail: record the initial submission.
    await prisma.reportAuditEntry.create({
      data: { reportId: report.id, actorId: user.id, fromStatus: null, toStatus: 'PENDING' },
    })

    scrubReviewer(user, report)

    if (recipientId) {
      await createNotification({
        userId: recipientId,
        type: 'DAILY_REPORT',
        title: 'New Daily Report',
        message: `${user.name} submitted a daily report: "${title}"`,
        link: reportsLink(report.recipient?.role, 'inbox', report.id),
      })
    }

    return NextResponse.json({ report }, { status: 201 })
  } catch (err) {
    console.error('Create report error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
