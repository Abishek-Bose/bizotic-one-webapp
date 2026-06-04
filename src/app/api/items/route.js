import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/items â€” List items with pagination, search, and filters
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    // Items are shared catalogue data with no per-user ownership. Every role
    // has a billing/new page whose line-item picker reads this endpoint, so any
    // authenticated user may LIST items. Mutations (POST/PUT/DELETE) stay
    // admin-only below.
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')
    const type = searchParams.get('type')
    const categoryId = searchParams.get('categoryId')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const skip = (page - 1) * limit

    const where = {}

    if (type) {
      where.type = type
    }

    if (categoryId) {
      where.categoryId = categoryId
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { itemCode: { contains: search, mode: 'insensitive' } },
        { hsnCode: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [items, total] = await Promise.all([
      db.item.findMany({
        where,
        include: { unit: true, category: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.item.count({ where }),
    ])

    return NextResponse.json({
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/items â€” Create item (Admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { name, type, hsnCode, unitId, categoryId, itemCode, imageUrl,
            salePrice, salePriceWithTax, wholesalePrice, purchasePrice,
            purchasePriceWithTax, taxRate, stockQty } = body

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Item name is required' }, { status: 400 })
    }

    // Check itemCode uniqueness if provided
    if (itemCode && itemCode.trim()) {
      const existing = await db.item.findUnique({
        where: { itemCode: itemCode.trim() }
      })
      if (existing) {
        return NextResponse.json({ error: 'Item code already exists' }, { status: 409 })
      }
    }

    // Verify unitId exists if provided
    if (unitId) {
      const unitExists = await db.itemUnit.findUnique({ where: { id: unitId } })
      if (!unitExists) {
        return NextResponse.json({ error: 'Unit not found' }, { status: 400 })
      }
    }

    // Verify categoryId exists if provided
    if (categoryId) {
      const catExists = await db.itemCategory.findUnique({ where: { id: categoryId } })
      if (!catExists) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 })
      }
    }

    const qty = stockQty || 0
    const purchase = purchasePrice || 0
    const stockValue = body.stockValue != null ? body.stockValue : qty * purchase

    const item = await db.item.create({
      data: {
        name: name.trim(),
        type: type || 'product',
        hsnCode: hsnCode || null,
        unitId: unitId || null,
        categoryId: categoryId || null,
        itemCode: itemCode ? itemCode.trim() : null,
        imageUrl: imageUrl || null,
        salePrice: salePrice || 0,
        salePriceWithTax: salePriceWithTax || false,
        wholesalePrice: wholesalePrice != null ? wholesalePrice : null,
        purchasePrice: purchase,
        purchasePriceWithTax: purchasePriceWithTax || false,
        taxRate: taxRate || 0,
        stockQty: qty,
        stockValue,
        openingStock: body.openingStock || 0,
        openingStockDate: body.openingStockDate ? new Date(body.openingStockDate) : null,
        reorderPoint: body.reorderPoint ?? null,
        minStockQty: body.minStockQty ?? null,
      },
      include: { unit: true, category: true },
    })

    return NextResponse.json({ item }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
