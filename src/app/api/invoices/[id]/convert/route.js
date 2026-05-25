import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { generateInvoiceNumber } from '@/lib/invoiceNumber'

// POST /api/invoices/[id]/convert â€” Convert estimate/proforma/SO to sale invoice
// Sets convertedFromId on new invoice so source stays visible (not cancelled)
// and the relation makes "open vs converted" queryable.
export async function POST(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const source = await db.invoice.findUnique({
      where: { id },
      include: { items: true, convertedTo: true },
    })
    if (!source) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    if (source.documentType === 'SALE_INVOICE') {
      return NextResponse.json({ error: 'Already a sale invoice' }, { status: 400 })
    }
    if (source.convertedTo) {
      return NextResponse.json({ error: 'Already converted to invoice ' + source.convertedTo.invoiceNumber }, { status: 400 })
    }

    const invoiceNumber = await generateInvoiceNumber('SALE_INVOICE', db)

    const invoice = await db.invoice.create({
      data: {
        invoiceNumber,
        convertedFromId: source.id,
        clientId: source.clientId,
        createdById: user.id,
        documentType: 'SALE_INVOICE',
        status: 'DRAFT',
        gstType: source.gstType,
        paymentMode: source.paymentMode,
        stateOfSupply: source.stateOfSupply,
        subtotal: source.subtotal,
        totalGst: source.totalGst,
        discountTotal: source.discountTotal,
        grandTotal: source.grandTotal,
        roundOff: source.roundOff,
        invoiceDate: new Date(),
        dueDate: source.dueDate,
        notes: source.notes,
        // Snapshot company/bank fields from source so the new invoice prints identically
        logoUrl: source.logoUrl,
        signatureUrl: source.signatureUrl,
        upiQrUrl: source.upiQrUrl,
        companyName: source.companyName,
        companyAddress: source.companyAddress,
        companyGstin: source.companyGstin,
        companyEmail: source.companyEmail,
        companyPhone: source.companyPhone,
        companyState: source.companyState,
        companyPan: source.companyPan,
        bankName: source.bankName,
        bankAccountNo: source.bankAccountNo,
        bankIfsc: source.bankIfsc,
        bankBranch: source.bankBranch,
        termsAndConditions: source.termsAndConditions,
        items: {
          create: source.items.map(item => ({
            itemId: item.itemId,
            description: item.description,
            hsnCode: item.hsnCode,
            qty: item.qty,
            unit: item.unit,
            rate: item.rate,
            priceWithTax: item.priceWithTax,
            discountPercent: item.discountPercent,
            discountAmount: item.discountAmount,
            taxPercent: item.taxPercent,
            cgst: item.cgst,
            sgst: item.sgst,
            igst: item.igst,
            total: item.total,
          })),
        },
      },
      include: {
        items: true,
        client: { select: { id: true, clientName: true } },
      },
    })

    // Stock decrement now that goods are confirmed sold
    for (const li of source.items) {
      if (!li.itemId) continue
      if (li.qty <= 0) continue
      await db.item.update({
        where: { id: li.itemId },
        data: { stockQty: { decrement: li.qty } },
      })
    }

    // Annotate source with conversion note (don't cancel â€” keep visible as a converted quote)
    await db.invoice.update({
      where: { id },
      data: { notes: `${source.notes || ''}\nConverted to ${invoiceNumber}`.trim() },
    })

    return NextResponse.json({ invoice }, { status: 201 })
  } catch (err) {
    console.error('Convert error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
