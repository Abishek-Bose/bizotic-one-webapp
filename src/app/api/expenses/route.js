import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/expenses — List expenses
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category')
    const userId = searchParams.get('userId')
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)

    const where = {}

    // Admin sees all, others see only their own
    if (!isAdmin(user)) {
      where.userId = user.id
    } else if (userId) {
      where.userId = userId
    }

    if (category) where.category = category

    if (from || to) {
      where.date = {}
      if (from) where.date.gte = new Date(from)
      if (to) where.date.lte = new Date(to + 'T23:59:59.999Z')
    }

    const [expenses, total] = await Promise.all([
      db.expense.findMany({
        where,
        include: {
          user: { select: { id: true, name: true } },
        },
        orderBy: { date: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.expense.count({ where }),
    ])

    return NextResponse.json({ expenses, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/expenses — Create expense
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { category, amount, date, description, receiptUrl } = body

    if (!category || !amount || !date) {
      return NextResponse.json({ error: 'category, amount, and date are required' }, { status: 400 })
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json({ error: 'amount must be a positive number' }, { status: 400 })
    }

    const expense = await db.expense.create({
      data: {
        userId: user.id,
        category,
        amount,
        date: new Date(date),
        description: description || null,
        receiptUrl: receiptUrl || null,
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ expense }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
