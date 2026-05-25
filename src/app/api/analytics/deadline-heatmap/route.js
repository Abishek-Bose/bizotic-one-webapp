import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'

// GET /api/analytics/deadline-heatmap?weeks=8
// Returns one row per day for the next N weeks across open Task.deadline and
// GstFilingEntry.dueDate. Org-scoped via forOrg.
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'analytics.view_team'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const weeks = Math.min(Math.max(parseInt(searchParams.get('weeks') || '8', 10), 1), 26)
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const end = new Date(today); end.setDate(end.getDate() + weeks * 7)

    const [filings, tasks] = await Promise.all([
      db.gstFilingEntry.findMany({
        where: { status: { in: ['PENDING', 'OVERDUE'] }, dueDate: { lte: end } },
        select: { dueDate: true },
      }),
      db.task.findMany({
        where: { status: { notIn: ['COMPLETED'] }, deadline: { lte: end } },
        select: { deadline: true },
      }),
    ])

    const dayKey = (d) => {
      const x = new Date(d)
      return new Date(x.getFullYear(), x.getMonth(), x.getDate()).toISOString().slice(0, 10)
    }
    const bucket = new Map() // key -> { taskCount, filingCount, overdueCount }
    const get = (k) => {
      if (!bucket.has(k)) bucket.set(k, { taskCount: 0, filingCount: 0, overdueCount: 0 })
      return bucket.get(k)
    }

    for (const f of filings) {
      const k = dayKey(f.dueDate)
      const row = get(k)
      row.filingCount++
      if (new Date(f.dueDate) < now) row.overdueCount++
    }
    for (const t of tasks) {
      if (!t.deadline) continue
      const k = dayKey(t.deadline)
      const row = get(k)
      row.taskCount++
      if (new Date(t.deadline) < now) row.overdueCount++
    }

    // Emit one row per day in range so the UI can render a stable grid.
    const days = []
    for (let i = -7; i < weeks * 7; i++) { // include last 7 days for context (overdue)
      const d = new Date(today); d.setDate(d.getDate() + i)
      const k = d.toISOString().slice(0, 10)
      days.push({ date: k, ...(bucket.get(k) || { taskCount: 0, filingCount: 0, overdueCount: 0 }) })
    }

    return NextResponse.json({ days, weeks, today: today.toISOString().slice(0, 10) })
  } catch (err) {
    console.error('deadline-heatmap error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
