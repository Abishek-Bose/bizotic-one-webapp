import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'

const ALLOWED_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST']

// POST /api/leads/import — bulk-create leads from parsed CSV rows.
// Body: { rows: [{ name, company, phone, email, district, state, status, source, notes }] }
// Rows without a name are skipped; unknown statuses fall back to NEW.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'leads.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { rows } = await req.json()
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: 'No rows to import' }, { status: 400 })
    }

    // Assign every imported lead to the user doing the import. Non-admins
    // only see leads where assignedToId === user.id (see GET /api/leads), so
    // without this the importer's own uploads vanish from their list.
    const now = new Date()

    const data = []
    let skipped = 0
    for (const r of rows) {
      const name = (r.name || '').trim()
      if (!name) { skipped++; continue }
      const status = (r.status || '').trim().toUpperCase()
      data.push({
        name,
        company: (r.company || '').trim() || null,
        phone: (r.phone || '').trim() || null,
        email: (r.email || '').trim() || null,
        district: (r.district || '').trim() || null,
        state: (r.state || '').trim() || null,
        status: ALLOWED_STATUSES.includes(status) ? status : 'NEW',
        source: (r.source || '').trim() || null,
        notes: (r.notes || '').trim() || null,
        assignedToId: user.id,
        assignedAt: now,
      })
    }

    if (data.length === 0) {
      return NextResponse.json(
        { error: 'No valid rows — every row needs a Name', created: 0, skipped },
        { status: 400 },
      )
    }

    const result = await db.lead.createMany({ data })

    await db.activity.create({
      data: {
        userId: user.id,
        action: 'LEAD_CREATED',
        details: `Imported ${result.count} lead(s) from CSV`,
      },
    })

    return NextResponse.json({ created: result.count, skipped })
  } catch (err) {
    console.error('POST /api/leads/import error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
