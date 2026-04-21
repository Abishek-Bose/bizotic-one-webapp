import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/accounting-clients — List all accounting clients
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)

    const where = {}

    if (search) {
      where.OR = [
        { clientName: { contains: search, mode: 'insensitive' } },
        { clientShortCode: { contains: search, mode: 'insensitive' } },
        { gstin: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ]
    }

    const [clients, total] = await Promise.all([
      prisma.accountingClient.findMany({
        where,
        include: {
          gstDetail: true,
          _count: { select: { gstFilings: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.accountingClient.count({ where }),
    ])

    return NextResponse.json({ clients, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/accounting-clients — Create accounting client (Admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const { clientName } = body

    if (!clientName) {
      return NextResponse.json({ error: 'clientName is required' }, { status: 400 })
    }

    // Auto-generate serial short code: AC0001, AC0002, ...
    const lastClient = await prisma.accountingClient.findFirst({
      where: { clientShortCode: { startsWith: 'AC' } },
      orderBy: { clientShortCode: 'desc' },
      select: { clientShortCode: true },
    })

    let nextNum = 1
    if (lastClient) {
      const num = parseInt(lastClient.clientShortCode.slice(2), 10)
      if (!isNaN(num)) nextNum = num + 1
    }
    const clientShortCode = `AC${String(nextNum).padStart(4, '0')}`

    const client = await prisma.accountingClient.create({
      data: {
        clientName,
        clientShortCode,
        ...(body.gstin != null && { gstin: body.gstin }),
        ...(body.gstRegistrationType != null && { gstRegistrationType: body.gstRegistrationType }),
        ...(body.state != null && { state: body.state }),
        ...(body.email != null && { email: body.email }),
        ...(body.phone != null && { phone: body.phone }),
        ...(body.billingAddress != null && { billingAddress: body.billingAddress }),
      },
    })

    return NextResponse.json({ client }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
