import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/expenses/[id] — Get single expense
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const db = forOrg(user.organizationId)
    const { id } = await params

    const expense = await db.expense.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true } },
      },
    })

    if (!expense) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 })
    }

    // Non-admin can only see their own expenses
    if (!isAdmin(user) && expense.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json({ expense })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/expenses/[id] — Update expense
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const db = forOrg(user.organizationId)
    const { id } = await params

    const existing = await db.expense.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 })
    }

    // Only owner or admin can edit
    if (!isAdmin(user) && existing.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()

    const expense = await db.expense.update({
      where: { id },
      data: {
        ...(body.category !== undefined && { category: body.category }),
        ...(body.amount !== undefined && { amount: parseFloat(body.amount) }),
        ...(body.date !== undefined && { date: new Date(body.date) }),
        ...(body.description !== undefined && { description: body.description || null }),
        ...(body.receiptUrl !== undefined && { receiptUrl: body.receiptUrl || null }),
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ expense })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/expenses/[id] — Delete expense
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const db = forOrg(user.organizationId)
    const { id } = await params

    const existing = await db.expense.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 })
    }

    // Only owner or admin can delete
    if (!isAdmin(user) && existing.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await db.expense.delete({ where: { id } })

    return NextResponse.json({ success: true, message: 'Expense deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
