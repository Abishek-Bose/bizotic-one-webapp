import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { uploadToS3, getPublicUrl } from '@/lib/s3'

// GET /api/reports — Get daily reports
// Team members see their own reports, Team leaders see their team's reports
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['team_leader', 'team_member', 'admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    let where = {}

    if (user.role === 'team_member') {
      // Members see only their own reports
      where = { userId: user.id }
    } else if (user.role === 'team_leader') {
      // Leaders see reports from their team members
      const teams = await prisma.team.findMany({
        where: { leaderId: user.id },
        include: { members: { select: { id: true } } },
      })
      const memberIds = teams.flatMap(t => t.members.map(m => m.id))
      // Include leader's own reports too
      memberIds.push(user.id)
      where = { userId: { in: memberIds } }
    }
    // admin and bdm see all reports

    const [reports, total] = await Promise.all([
      prisma.dailyReport.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, employeeId: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.dailyReport.count({ where }),
    ])

    return NextResponse.json({ reports, total, page, limit })
  } catch (err) {
    console.error('Get reports error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/reports — Submit a daily report (team_leader, team_member)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['team_leader', 'team_member', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await req.formData()
    const title = formData.get('title')
    const description = formData.get('description')
    const screenshot = formData.get('screenshot')

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 })
    }

    let screenshotUrl = null
    let screenshotId = null

    // Upload screenshot to S3 if provided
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
        title,
        description,
        screenshotUrl,
        screenshotId,
      },
      include: {
        user: { select: { id: true, name: true, email: true, employeeId: true } },
      },
    })

    // Notify team leader if submitter is a member
    if (user.role === 'team_member' && user.teamId) {
      const team = await prisma.team.findFirst({ where: { members: { some: { id: user.id } } } })
      if (team) {
        const { createNotification } = await import('@/lib/notifications')
        await createNotification({
          userId: team.leaderId,
          type: 'DAILY_REPORT',
          title: 'New Daily Report',
          message: `${user.name} submitted a daily report: "${title}"`,
          link: '/leader/reports',
        })
      }
    }

    return NextResponse.json({ report }, { status: 201 })
  } catch (err) {
    console.error('Create report error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
