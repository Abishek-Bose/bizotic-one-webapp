import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'
import { calcInvoiceTotals } from '@/lib/gst'

async function loadOwned(id, user, db) {
  const quote = await db.netPriceQuote.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, clientName: true, clientShortCode: true, gstin: true, state: true } },
      items: true,
      createdBy: { select: { id: true, name: true } },
      convertedToInvoice: { select: { id: true, invoiceNumber: true } },
    },
  })
  if (!quote) return { error: 'Quote not found', status: 404 }
  if (!isAdmin(user) && quote.createdById !== user.id) {
    return { error: 'Forbidden', status: 403 }
  }
  return { quote }
}

export async function GET(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'netPriceQuotes.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)
    const { id } = await params
    const { quote, error, status } = await loadOwned(id, user, db)
    if (error) return NextResponse.json({ error }, { status })
    return NextResponse.json({ quote })
  } catch (err) {
    console.error('GET /api/net-price-quotes/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/net-price-quotes/[id] — edit a draft. Converted quotes are locked.
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'netPriceQuotes.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)
    const { id } = await params
    const { quote: existing, error, status } = await loadOwned(id, user, db)
    if (error) return NextResponse.json({ error }, { status })
    if (existing.status === 'CONVERTED') {
      return NextResponse.json({ error: 'Cannot edit a quote that has been converted to an invoice' }, { status: 409 })
    }

    const body = await req.json()
    const { clientId, validUntil, notes, items } = body
    if (!clientId) return NextResponse.json({ error: 'clientId is required' }, { status: 400 })
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'At least one line item is required' }, { status: 400 })
    }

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

    const updated = await db.$transaction(async (tx) => {
      await tx.netPriceQuoteItem.deleteMany({ where: { quoteId: id } })
      return tx.netPriceQuote.update({
        where: { id },
        data: {
          clientId,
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
                  taxAmount: d.igst,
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
    })

    return NextResponse.json({ quote: updated })
  } catch (err) {
    console.error('PUT /api/net-price-quotes/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/net-price-quotes/[id] — drafts only.
export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'netPriceQuotes.delete'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)
    const { id } = await params
    const { quote, error, status } = await loadOwned(id, user, db)
    if (error) return NextResponse.json({ error }, { status })
    if (quote.status === 'CONVERTED') {
      return NextResponse.json({ error: 'Cannot delete a quote that has been converted to an invoice' }, { status: 409 })
    }
    await db.netPriceQuote.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/net-price-quotes/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
