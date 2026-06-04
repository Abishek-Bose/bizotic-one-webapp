import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/items/[id] â€” Get item detail with transaction history
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    // Any authenticated user may READ a single item — billing pickers across
    // all roles need it. Mutations (PUT/DELETE) stay admin-only below.
    const db = forOrg(user.organizationId)

    const { id } = await params

    const item = await db.item.findUnique({
      where: { id },
      include: {
        unit: true,
        category: true,
        invoiceItems: {
          take: 20,
          orderBy: { invoice: { invoiceDate: 'desc' } },
          include: {
            invoice: {
              select: {
                invoiceNumber: true,
                invoiceDate: true,
                status: true,
                client: { select: { clientName: true } },
              },
            },
          },
        },
      },
    })

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    return NextResponse.json({ item })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/items/[id] â€” Update item (Admin only)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()

    const existing = await db.item.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    // Check itemCode uniqueness if changed
    if (body.itemCode !== undefined) {
      const code = body.itemCode ? body.itemCode.trim() : null
      if (code && code !== existing.itemCode) {
        const duplicate = await db.item.findUnique({
          where: { itemCode: code }
        })
        if (duplicate) {
          return NextResponse.json({ error: 'Item code already exists' }, { status: 409 })
        }
      }
      body.itemCode = code
    }

    // Verify unitId if provided
    if (body.unitId) {
      const unitExists = await db.itemUnit.findUnique({ where: { id: body.unitId } })
      if (!unitExists) {
        return NextResponse.json({ error: 'Unit not found' }, { status: 400 })
      }
    }

    // Verify categoryId if provided
    if (body.categoryId) {
      const catExists = await db.itemCategory.findUnique({ where: { id: body.categoryId } })
      if (!catExists) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 })
      }
    }

    // Build selective update data
    const data = {}
    const fields = ['name', 'type', 'hsnCode', 'unitId', 'categoryId', 'itemCode',
                     'imageUrl', 'salePrice', 'salePriceWithTax', 'wholesalePrice',
                     'purchasePrice', 'purchasePriceWithTax', 'taxRate', 'stockQty', 'stockValue',
                     'openingStock', 'openingStockDate', 'reorderPoint', 'minStockQty']

    for (const field of fields) {
      if (body[field] !== undefined) {
        data[field] = field === 'name' && body[field] ? body[field].trim() : body[field]
      }
    }

    // Auto-compute stockValue if stockQty or purchasePrice changed but stockValue wasn't explicitly set
    if (body.stockValue === undefined && (body.stockQty !== undefined || body.purchasePrice !== undefined)) {
      const qty = body.stockQty !== undefined ? body.stockQty : existing.stockQty
      const price = body.purchasePrice !== undefined ? body.purchasePrice : existing.purchasePrice
      data.stockValue = qty * price
    }

    const item = await db.item.update({
      where: { id },
      data,
      include: { unit: true, category: true },
    })

    return NextResponse.json({ item })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/items/[id] â€” Delete item (Admin only)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const existing = await db.item.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    const invoiceItemCount = await db.invoiceItem.count({ where: { itemId: id } })
    if (invoiceItemCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete item used in invoices. Remove invoice references first.' },
        { status: 400 }
      )
    }

    await db.item.delete({ where: { id } })

    return NextResponse.json({ success: true, message: 'Item deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
