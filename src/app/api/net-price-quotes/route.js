import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'
import { generateQuoteNumber } from '@/lib/quoteNumber'
import { calcInvoiceTotals } from '@/lib/gst'

// GET /api/net-price-quotes — list quotes with filters
// Non-admins only see quotes they created.
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'netPriceQuotes.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const clientId = searchParams.get('clientId')
    const search = (searchParams.get('search') || '').trim()
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)

    const where = {}
    if (!isAdmin(user)) where.createdById = user.id
    if (status) where.status = status
    if (clientId) where.clientId = clientId
    if (search) {
      where.OR = [
        { quoteNumber: { contains: search, mode: 'insensitive' } },
        { client: { clientName: { contains: search, mode: 'insensitive' } } },
      ]
    }

    const [quotes, total] = await Promise.all([
      db.netPriceQuote.findMany({
        where,
        include: {
          client: { select: { id: true, clientName: true, clientShortCode: true } },
          createdBy: { select: { id: true, name: true } },
          convertedToInvoice: { select: { id: true, invoiceNumber: true } },
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.netPriceQuote.count({ where }),
    ])

    return NextResponse.json({ quotes, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/net-price-quotes error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/net-price-quotes — create a draft quote
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'netPriceQuotes.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { clientId, validUntil, notes, items } = body

    if (!clientId) return NextResponse.json({ error: 'clientId is required' }, { status: 400 })
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'At least one line item is required' }, { status: 400 })
    }

    // GST type is informational here — quotes don't split CGST/SGST vs IGST
    // by state-of-supply the way an invoice does. We compute taxAmount as the
    // total tax for the line and let the convert step build the invoice with
    // the proper gstType chosen at that point.
    const totals = calcInvoiceTotals(
      items.map(i => ({
        rate: Number(i.rate) || 0,
        qty: Number(i.qty) || 0,
        taxPercent: Number(i.taxPercent) || 0,
        discountPercent: Number(i.discountPercent) || 0,
        discountAmount: Number(i.discountAmount) || 0,
      })),
      'IGST',
      false,
    )

    const quoteNumber = await generateQuoteNumber(db)

    const quote = await db.netPriceQuote.create({
      data: {
        quoteNumber,
        clientId,
        createdById: user.id,
        validUntil: validUntil ? new Date(validUntil) : null,
        notes: notes || null,
        subtotal: totals.subtotal,
        discountTotal: totals.discountTotal,
        totalGst: totals.totalGst,
        grandTotal: totals.grandTotal,
        items: {
          createMany: {
            data: totals.itemDetails.map((d, idx) => {
              const src = items[idx] || {}
              return {
                itemId: src.itemId || null,
                description: src.description || '',
                hsnCode: src.hsnCode || null,
                qty: Number(src.qty) || 0,
                unit: src.unit || null,
                rate: Number(src.rate) || 0,
                taxPercent: Number(src.taxPercent) || 0,
                discountPercent: Number(src.discountPercent) || 0,
                discountAmount: Number(src.discountAmount) || 0,
                taxableAmount: d.taxableAmount,
                taxAmount: d.igst, // single tax bucket for the quote stage
                total: d.total,
              }
            }),
          },
        },
      },
      include: {
        client: { select: { id: true, clientName: true } },
        items: true,
      },
    })

    return NextResponse.json({ quote }, { status: 201 })
  } catch (err) {
    console.error('POST /api/net-price-quotes error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
