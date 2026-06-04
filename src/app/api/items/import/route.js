import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { bufferToRows } from '@/lib/excel'

// Items are either products or services, and the Items page filters by an exact
// `type` match (type=product / type=service). Import must normalise the free-text
// "Type" column to one of those two canonical values — otherwise values like
// "Product " (trailing space), "Products", or "Goods" get stored verbatim and
// the imported item shows up in NEITHER tab ("imported items not showing").
function normaliseItemType(raw) {
  const t = (raw ?? '').toString().trim().toLowerCase()
  return t.startsWith('serv') ? 'service' : 'product'
}

// POST /api/items/import â€” multipart/form-data with field "file"
// Header row must include: Name (required), HSN Code, Sale Price, Tax Rate (%),
// Stock Qty, Unit, Category, Purchase Price, Wholesale Price, Item Code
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

  // Cache categories + units once for all rows
  const [categories, units] = await Promise.all([
    db.itemCategory.findMany(),
    db.itemUnit.findMany(),
  ])
  const catByName = new Map(categories.map(c => [c.name.toLowerCase(), c.id]))
  const unitByCode = new Map(units.map(u => [u.shortName.toLowerCase(), u.id]))

  let created = 0, updated = 0, skipped = 0
  const errors = []
  // Track how many rows landed in each tab so the UI can jump the user to the
  // tab that actually received the import (products vs services). Without this,
  // importing services while viewing the PRODUCTS tab looks like "X created but
  // nothing showing".
  const byType = { product: 0, service: 0 }

  for (const [idx, r] of rows.entries()) {
    const name = (r['Name'] || '').toString().trim()
    if (!name) { skipped++; errors.push(`Row ${idx + 2}: Name is required`); continue }

    const itemCode = r['Item Code']?.toString().trim() || null
    const data = {
      name,
      type: normaliseItemType(r['Type']),
      hsnCode: r['HSN Code']?.toString().trim() || null,
      salePrice: parseFloat(r['Sale Price']) || 0,
      salePriceWithTax: ['yes', 'true', '1'].includes(String(r['Sale Price With Tax']).toLowerCase()),
      purchasePrice: parseFloat(r['Purchase Price']) || 0,
      wholesalePrice: r['Wholesale Price'] != null && r['Wholesale Price'] !== '' ? parseFloat(r['Wholesale Price']) : null,
      taxRate: parseFloat(r['Tax Rate (%)']) || 0,
      stockQty: parseFloat(r['Stock Qty']) || 0,
    }

    const catName = r['Category']?.toString().trim().toLowerCase()
    if (catName && catByName.has(catName)) data.categoryId = catByName.get(catName)

    const unitCode = r['Unit']?.toString().trim().toLowerCase()
    if (unitCode && unitByCode.has(unitCode)) data.unitId = unitByCode.get(unitCode)

    try {
      if (itemCode) {
        const existing = await db.item.findUnique({ where: { itemCode } })
        if (existing) {
          await db.item.update({ where: { id: existing.id }, data })
          updated++
          byType[data.type] = (byType[data.type] || 0) + 1
          continue
        }
        data.itemCode = itemCode
      }
      await db.item.create({ data })
      created++
      byType[data.type] = (byType[data.type] || 0) + 1
    } catch (e) {
      skipped++
      errors.push(`Row ${idx + 2}: ${e.message}`)
    }
  }

  return NextResponse.json({ created, updated, skipped, byType, errors: errors.slice(0, 20) })
}
