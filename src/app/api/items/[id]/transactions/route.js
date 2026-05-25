import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

const ADJUSTMENT_LABELS = {
  OPENING_STOCK:      'Opening Stock',
  CORRECTION:         'Stock Correction',
  DAMAGE:             'Damaged',
  THEFT:              'Lost / Theft',
  RETURN_TO_SUPPLIER: 'Returned to Supplier',
  MANUAL:             'Manual Adjustment',
}

// GET /api/items/[id]/transactions — unified timeline of stock movements
// Returns sales (decrement), credit notes (increment), and stock adjustments
// with running balance computed from current stockQty backward.
export async function GET(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = forOrg(user.organizationId)

  const item = await db.item.findUnique({ where: { id }, select: { stockQty: true } })
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const [invoiceLines, adjustments] = await Promise.all([
    db.invoiceItem.findMany({
      where: {
        itemId: id,
        invoice: {
          status: { not: 'CANCELLED' },
          documentType: { in: ['SALE_INVOICE', 'CREDIT_NOTE'] },
        },
      },
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            invoiceDate: true,
            documentType: true,
            client: { select: { id: true, clientName: true } },
          },
        },
      },
      orderBy: { invoice: { invoiceDate: 'desc' } },
    }),
    db.stockAdjustment.findMany({
      where: { itemId: id },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  const events = [
    ...invoiceLines.map(li => ({
      kind: li.invoice.documentType === 'CREDIT_NOTE' ? 'credit_note' : 'sale',
      label: li.invoice.documentType === 'CREDIT_NOTE' ? 'Credit Note' : 'Sale',
      qty:   li.invoice.documentType === 'CREDIT_NOTE' ? li.qty : -li.qty,
      ref:   li.invoice.invoiceNumber,
      refId: li.invoice.id,
      party: li.invoice.client?.clientName || '—',
      at:    li.invoice.invoiceDate,
    })),
    ...adjustments.map(adj => ({
      kind:  'adjustment',
      label: ADJUSTMENT_LABELS[adj.reason] || adj.reason,
      qty:   adj.qtyChange,
      ref:   adj.reason,
      refId: adj.id,
      party: adj.notes || '',
      at:    adj.createdAt,
    })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at))

  // Running balance: start at current and walk backward
  let running = item.stockQty
  for (const ev of events) {
    ev.balanceAfter = Math.round(running * 100) / 100
    running = Math.round((running - ev.qty) * 100) / 100
  }

  return NextResponse.json({ events, currentStock: item.stockQty })
}
