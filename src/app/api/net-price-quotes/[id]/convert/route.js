import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'
import { calcInvoiceTotals } from '@/lib/gst'
import { generateInvoiceNumber } from '@/lib/invoiceNumber'

// POST /api/net-price-quotes/[id]/convert — turn a DRAFT quote into a
// SALE_INVOICE. GST split (CGST/SGST vs IGST) is inferred from the company
// state vs client state; falls back to CGST_SGST.
export async function POST(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'netPriceQuotes.edit')) || !(await userHasPermission(user, 'billing.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const quote = await db.netPriceQuote.findUnique({
      where: { id },
      include: { items: true, client: true },
    })
    if (!quote) return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    if (!isAdmin(user) && quote.createdById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (quote.status === 'CONVERTED') {
      return NextResponse.json({ error: 'Quote already converted', invoiceId: quote.convertedToInvoiceId }, { status: 409 })
    }
    if (!quote.items.length) {
      return NextResponse.json({ error: 'Cannot convert an empty quote' }, { status: 400 })
    }

    const company = await db.companySettings.findFirst({
      where: { isDefault: true },
    }) || await db.companySettings.findFirst()

    const clientState = (quote.client.state || '').trim().toLowerCase()
    const companyState = (company?.companyState || '').trim().toLowerCase()
    const gstType = !clientState || !companyState || clientState === companyState ? 'CGST_SGST' : 'IGST'

    const totals = calcInvoiceTotals(
      quote.items.map(i => ({
        rate: i.rate,
        qty: i.qty,
        taxPercent: i.taxPercent,
        discountPercent: i.discountPercent,
        discountAmount: i.discountAmount,
      })),
      gstType,
      false,
    )

    const invoiceNumber = await generateInvoiceNumber('SALE_INVOICE', db)

    const invoice = await db.$transaction(async (tx) => {
      const created = await tx.invoice.create({
        data: {
          invoiceNumber,
          clientId: quote.clientId,
          createdById: user.id,
          documentType: 'SALE_INVOICE',
          status: 'DRAFT',
          gstType,
          stateOfSupply: quote.client.state || null,
          subtotal: totals.subtotal,
          totalGst: totals.totalGst,
          discountTotal: totals.discountTotal,
          grandTotal: totals.grandTotal,
          notes: quote.notes || null,
          companyName: company?.companyName || null,
          companyAddress: company?.companyAddress || null,
          companyGstin: company?.companyGstin || null,
          companyEmail: company?.companyEmail || null,
          companyPhone: company?.companyPhone || null,
          companyState: company?.companyState || null,
          companyPan: company?.companyPan || null,
          bankName: company?.bankName || null,
          bankAccountNo: company?.bankAccountNo || null,
          bankIfsc: company?.bankIfsc || null,
          bankBranch: company?.bankBranch || null,
          termsAndConditions: company?.termsAndConditions || null,
          logoUrl: company?.logoUrl || null,
          signatureUrl: company?.signatureUrl || null,
          upiQrUrl: company?.upiQrUrl || null,
          items: {
            createMany: {
              data: totals.itemDetails.map((d, idx) => {
                const src = quote.items[idx]
                return {
                  itemId: src.itemId || null,
                  description: src.description,
                  hsnCode: src.hsnCode || null,
                  qty: src.qty,
                  unit: src.unit || null,
                  rate: src.rate,
                  priceWithTax: false,
                  discountPercent: src.discountPercent || 0,
                  discountAmount: src.discountAmount || 0,
                  taxPercent: src.taxPercent || 0,
                  cgst: d.cgst,
                  sgst: d.sgst,
                  igst: d.igst,
                  total: d.total,
                }
              }),
            },
          },
        },
        select: { id: true, invoiceNumber: true },
      })

      await tx.netPriceQuote.update({
        where: { id: quote.id },
        data: {
          status: 'CONVERTED',
          convertedToInvoiceId: created.id,
          convertedAt: new Date(),
        },
      })

      return created
    })

    return NextResponse.json({ invoice })
  } catch (err) {
    console.error('POST /api/net-price-quotes/[id]/convert error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
