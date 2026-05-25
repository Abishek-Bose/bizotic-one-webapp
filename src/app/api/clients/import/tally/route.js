import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { parseTallyXml } from '@/lib/tally'
import { normaliseGstin, normalisePhone } from '@/lib/validation'

// POST /api/clients/import/tally — multipart/form-data with field "file" (.xml)
// Imports Tally ledger masters as clients in the caller's organization.
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const db = forOrg(user.organizationId)

  const formData = await req.formData()
  const file = formData.get('file')
  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const { rows, errors: parseErrors } = parseTallyXml(buffer)
  if (rows.length === 0) {
    return NextResponse.json({ error: 'No ledger masters found in this Tally XML', created: 0, skipped: 0, errors: parseErrors }, { status: 400 })
  }

  // Existing clients in the org for dedupe (by GSTIN and by name).
  const existing = await db.client.findMany({ select: { gstin: true, clientName: true } })
  const seenGstin = new Set(existing.filter((c) => c.gstin).map((c) => c.gstin.toUpperCase()))
  const seenName = new Set(existing.map((c) => c.clientName.trim().toLowerCase()))

  // Next short code starting point (scoped to this org).
  const last = await db.client.findFirst({
    where: { clientShortCode: { startsWith: 'C' } },
    orderBy: { clientShortCode: 'desc' },
    select: { clientShortCode: true },
  })
  let nextNum = last ? (parseInt(last.clientShortCode.slice(1), 10) || 0) + 1 : 1

  let created = 0, skipped = 0
  const errors = [...parseErrors]

  for (const row of rows) {
    try {
      const gstin = row.gstin ? normaliseGstin(row.gstin) : null
      const nameKey = row.clientName.trim().toLowerCase()
      if ((gstin && seenGstin.has(gstin.toUpperCase())) || seenName.has(nameKey)) {
        skipped++
        continue
      }

      const clientShortCode = `C${String(nextNum).padStart(4, '0')}`
      await db.client.create({
        data: {
          clientName: row.clientName,
          clientShortCode,
          gstin: gstin || null,
          state: row.state || null,
          email: row.email || null,
          phone: row.phone ? (normalisePhone(row.phone) || null) : null,
          billingAddress: row.billingAddress || null,
          openingBalance: row.openingBalance || 0,
        },
      })
      seenName.add(nameKey)
      if (gstin) seenGstin.add(gstin.toUpperCase())
      nextNum++
      created++
    } catch (e) {
      errors.push({ name: row.clientName, error: e.message })
    }
  }

  return NextResponse.json({ created, skipped, errors, totalParsed: rows.length })
}
