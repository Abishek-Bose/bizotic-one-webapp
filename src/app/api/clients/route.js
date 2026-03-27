import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/clients — List all clients (Admin, BDM)
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    const where = user.role === 'bdm' ? { bdmId: user.id } : {}

    // Search by client name or short code
    if (search) {
      where.OR = [
        { clientName: { contains: search } },
        { clientShortCode: { contains: search } },
      ]
    }

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        include: {
          bdm: { select: { id: true, name: true, email: true } },
          _count: { select: { tasks: true, invoices: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.client.count({ where })
    ])

    return NextResponse.json({ clients, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/clients — Create client (Admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const { clientName, clientShortCode, bdmId } = body

    if (!clientName || !clientShortCode || !bdmId) {
      return NextResponse.json({ error: 'clientName, clientShortCode, and bdmId are required' }, { status: 400 })
    }

    // Check if short code already exists
    const existing = await prisma.client.findUnique({
      where: { clientShortCode }
    })

    if (existing) {
      return NextResponse.json({ error: 'Client short code already exists' }, { status: 409 })
    }

    // Verify BDM exists and has the bdm role
    const bdm = await prisma.user.findUnique({ where: { id: bdmId } })
    if (!bdm || bdm.role !== 'bdm') {
      return NextResponse.json({ error: 'Invalid BDM user' }, { status: 400 })
    }

    const client = await prisma.client.create({
      data: {
        clientName,
        clientShortCode,
        bdmId,
        ...(body.gstin != null && { gstin: body.gstin }),
        ...(body.gstRegistrationType != null && { gstRegistrationType: body.gstRegistrationType }),
        ...(body.state != null && { state: body.state }),
        ...(body.email != null && { email: body.email }),
        ...(body.phone != null && { phone: body.phone }),
        ...(body.billingAddress != null && { billingAddress: body.billingAddress }),
        ...(body.shippingAddress != null && { shippingAddress: body.shippingAddress }),
        ...(body.creditLimit != null && { creditLimit: parseFloat(body.creditLimit) }),
        ...(body.openingBalance != null && { openingBalance: parseFloat(body.openingBalance) }),
      },
      include: {
        bdm: { select: { id: true, name: true, email: true } }
      }
    })

    return NextResponse.json({ client }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
