import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// GET /api/mca-form-deadlines — list every configured MCA form deadline.
// Admin / sub-admin only.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const deadlines = await db.mcaFormDeadline.findMany({
      orderBy: [{ category: 'asc' }, { form: 'asc' }],
    })
    return NextResponse.json({ deadlines })
  } catch (err) {
    console.error('GET /api/mca-form-deadlines error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/mca-form-deadlines — set (or clear) the deadline for one
// (category, form). Body: { category, form, deadline }. A null/empty
// deadline clears the row. Admin / sub-admin only.
export async function PUT(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const body = await req.json().catch(() => ({}))
    const category = typeof body.category === 'string' ? body.category.trim() : ''
    const form = typeof body.form === 'string' ? body.form.trim() : ''
    if (!category || !form) {
      return NextResponse.json({ error: 'category and form are required' }, { status: 400 })
    }

    // Empty deadline → clear the configured date for this form.
    if (!body.deadline) {
      await db.mcaFormDeadline.deleteMany({ where: { category, form } })
      return NextResponse.json({ success: true, cleared: true })
    }

    const deadline = new Date(body.deadline)
    if (isNaN(deadline.getTime())) {
      return NextResponse.json({ error: 'Invalid deadline date' }, { status: 400 })
    }

    const entry = await db.mcaFormDeadline.upsert({
      where: { category_form: { category, form } },
      update: { deadline },
      create: { category, form, deadline },
    })
    return NextResponse.json({ deadline: entry })
  } catch (err) {
    console.error('PUT /api/mca-form-deadlines error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
