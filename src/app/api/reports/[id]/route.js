import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { notify } from '@/lib/notify'
import { scrubReviewer, filterAuditEntries } from '@/lib/reportVisibility'

const VALID_STATUSES = ['PENDING', 'REVIEWED', 'APPROVED', 'CHANGES_REQUESTED']

// GET /api/reports/[id] — full report with comments
export async function GET(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = forOrg(user.organizationId)

  const report = await db.dailyReport.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, employeeId: true, profilePicture: true, role: true } },
      recipient: { select: { id: true, name: true, role: true } },
      reviewedBy: { select: { id: true, name: true } },
      comments: {
        orderBy: { createdAt: 'asc' },
        include: { user: { select: { id: true, name: true, profilePicture: true, role: true } } },
      },
      auditEntries: {
        orderBy: { createdAt: 'asc' },
        include: { actor: { select: { id: true, name: true, role: true } } },
      },
    },
  })
  if (!report) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const canSee =
    isAdmin(user) ||
    user.role === 'bdm' ||
    report.userId === user.id ||
    report.recipientId === user.id
  if (!canSee) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  report.auditEntries = filterAuditEntries(user, report, report.auditEntries)
  scrubReviewer(user, report)

  return NextResponse.json({ report })
}

// PATCH /api/reports/[id] — update status (recipient or admin only)
export async function PATCH(req, { params }) {
  try {
    const { id } = await params
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const body = await req.json()
    const { status } = body
    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }
    const db = forOrg(user.organizationId)

    const report = await db.dailyReport.findUnique({ where: { id } })
    if (!report) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const canReview = isAdmin(user) || report.recipientId === user.id
    if (!canReview) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const fromStatus = report.status
    const updated = await db.dailyReport.update({
      where: { id },
      data: {
        status,
        reviewedById: user.id,
        reviewedAt: new Date(),
      },
      include: {
        user: { select: { id: true, name: true, email: true, profilePicture: true, role: true } },
        recipient: { select: { id: true, name: true, role: true } },
        reviewedBy: { select: { id: true, name: true } },
      },
    })

    // Audit trail: record this status transition. Do this even for
    // no-op transitions (same → same) so the action is still attributed
    // to the actor in case it matters for downstream reporting.
    await db.reportAuditEntry.create({
      data: { reportId: id, actorId: user.id, fromStatus, toStatus: status },
    })

    scrubReviewer(user, updated)

    await notify({
      scope: 'user',
      recipientId: report.userId,
      organizationId: user.organizationId,
      event: 'DAILY_REPORT',
      context: {
        title: `Report ${status.replace('_', ' ').toLowerCase()}`,
        message: `${user.name} updated your report "${report.title}" to ${status.replace('_', ' ')}.`,
      },
    })

    return NextResponse.json({ report: updated })
  } catch (err) {
    console.error('Update report error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
