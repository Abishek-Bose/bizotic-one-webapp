import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

const VALID_REASONS = ['DAMAGE', 'THEFT', 'CORRECTION', 'OPENING_STOCK', 'RETURN_TO_SUPPLIER', 'MANUAL']

// GET /api/items/[id]/adjust-stock â€” list adjustment history for an item
export async function GET(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = forOrg(user.organizationId)

  const adjustments = await db.stockAdjustment.findMany({
    where: { itemId: id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })
  return NextResponse.json({ adjustments })
}

// POST /api/items/[id]/adjust-stock â€” record a manual adjustment + apply to stock
export async function POST(req, { params }) {
  try {
    const { id } = await params
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { qtyChange, reason, notes } = await req.json()
    const delta = parseFloat(qtyChange)
    if (isNaN(delta) || delta === 0) {
      return NextResponse.json({ error: 'qtyChange must be a non-zero number' }, { status: 400 })
    }
    if (!VALID_REASONS.includes(reason)) {
      return NextResponse.json({ error: 'Invalid reason' }, { status: 400 })
    }

    const item = await db.item.findUnique({ where: { id } })
    if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 })

    const [adjustment] = await db.$transaction([
      db.stockAdjustment.create({
        data: { itemId: id, qtyChange: delta, reason, notes: notes?.trim() || null, userId: user.id },
      }),
      db.item.update({
        where: { id },
        data: { stockQty: { increment: delta } },
      }),
    ])

    return NextResponse.json({ adjustment }, { status: 201 })
  } catch (err) {
    console.error('Stock adjust error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
