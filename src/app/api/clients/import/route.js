import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { bufferToRows } from '@/lib/excel'

// POST /api/clients/import â€” multipart/form-data with field "file"
// Header row: Party Name (required), GSTIN, GST Reg Type, State, Email, Phone,
// Billing Address, Shipping Address, Credit Limit, Opening Balance
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const db = forOrg(user.organizationId)

  const formData = await req.formData()
  const file = formData.get('file')
  if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  const rows = bufferToRows(buffer)

  // BDMs can only import for themselves; admins must specify a BDM column or it falls back to themselves
  const defaultBdmId = user.role === 'bdm' ? user.id : user.id
  const bdms = await db.user.findMany({ where: { role: 'bdm', isActive: true, isDeleted: false } })
  const bdmByName = new Map(bdms.map(b => [b.name.toLowerCase(), b.id]))

  // Compute next short code starting point
  const last = await db.client.findFirst({
    where: { clientShortCode: { startsWith: 'C' } },
    orderBy: { clientShortCode: 'desc' },
    select: { clientShortCode: true },
  })
  let nextNum = last ? (parseInt(last.clientShortCode.slice(1), 10) || 0) + 1 : 1

  let created = 0, skipped = 0
  const errors = []

  for (const [idx, r] of rows.entries()) {
    const clientName = (r['Party Name'] || '').toString().trim()
    if (!clientName) { skipped++; errors.push(`Row ${idx + 2}: Party Name required`); continue }

    let bdmId = defaultBdmId
    const bdmName = r['BDM']?.toString().trim().toLowerCase()
    if (isAdmin(user) && bdmName && bdmByName.has(bdmName)) {
      bdmId = bdmByName.get(bdmName)
    }

    const code = `C${String(nextNum++).padStart(4, '0')}`
    try {
      await db.client.create({
        data: {
          clientName,
          clientShortCode: code,
          bdmId,
          gstin: r['GSTIN']?.toString().trim() || null,
          gstRegistrationType: r['GST Reg Type']?.toString().trim() || null,
          state: r['State']?.toString().trim() || null,
          email: r['Email']?.toString().trim() || null,
          phone: r['Phone']?.toString().trim() || null,
          billingAddress: r['Billing Address']?.toString().trim() || null,
          shippingAddress: r['Shipping Address']?.toString().trim() || null,
          creditLimit: r['Credit Limit'] != null && r['Credit Limit'] !== '' ? parseFloat(r['Credit Limit']) : null,
          openingBalance: r['Opening Balance'] != null && r['Opening Balance'] !== '' ? parseFloat(r['Opening Balance']) : 0,
        },
      })
      created++
    } catch (e) {
      skipped++
      errors.push(`Row ${idx + 2}: ${e.message}`)
    }
  }

  return NextResponse.json({ created, skipped, errors: errors.slice(0, 20) })
}
