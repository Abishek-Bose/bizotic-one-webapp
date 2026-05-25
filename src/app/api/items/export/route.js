import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { rowsToXlsxBuffer, xlsxResponse } from '@/lib/excel'
import { NextResponse } from 'next/server'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = forOrg(user.organizationId)

  const items = await db.item.findMany({
    include: { unit: true, category: true },
    orderBy: { name: 'asc' },
  })

  const rows = items.map(i => ({
    'Item Code':       i.itemCode || '',
    'Name':            i.name,
    'Type':            i.type,
    'HSN Code':        i.hsnCode || '',
    'Category':        i.category?.name || '',
    'Unit':            i.unit?.shortName || '',
    'Sale Price':      i.salePrice,
    'Sale Price With Tax': i.salePriceWithTax ? 'Yes' : 'No',
    'Purchase Price':  i.purchasePrice,
    'Wholesale Price': i.wholesalePrice ?? '',
    'Tax Rate (%)':    i.taxRate,
    'Stock Qty':       i.stockQty,
    'Stock Value':     i.stockValue,
  }))

  const buffer = rowsToXlsxBuffer(rows, 'Items')
  return xlsxResponse(buffer, `items-${new Date().toISOString().slice(0, 10)}.xlsx`)
}
