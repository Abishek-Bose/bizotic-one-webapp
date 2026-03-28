import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { generateInvoiceNumber } from '@/lib/invoiceNumber'

// POST /api/invoices/[id]/convert — Convert estimate/proforma to sale invoice
export async function POST(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params

    const source = await prisma.invoice.findUnique({
      where: { id },
      include: { items: true },
    })

    if (!source) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    if (source.documentType === 'SALE_INVOICE') {
      return NextResponse.json({ error: 'Already a sale invoice' }, { status: 400 })
    }

    const invoiceNumber = await generateInvoiceNumber('SALE_INVOICE')

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        clientId: source.clientId,
        createdById: user.id,
        documentType: 'SALE_INVOICE',
        status: 'DRAFT',
        gstType: source.gstType,
        paymentMode: source.paymentMode,
        stateOfSupply: source.stateOfSupply,
        subtotal: source.subtotal,
        totalGst: source.totalGst,
        grandTotal: source.grandTotal,
        roundOff: source.roundOff,
        invoiceDate: new Date(),
        dueDate: source.dueDate,
        notes: source.notes,
        items: {
          create: source.items.map(item => ({
            itemId: item.itemId,
            description: item.description,
            hsnCode: item.hsnCode,
            qty: item.qty,
            unit: item.unit,
            rate: item.rate,
            priceWithTax: item.priceWithTax,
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

    // Mark the source as cancelled (converted)
    await prisma.invoice.update({
      where: { id },
      data: { status: 'CANCELLED', notes: `${source.notes || ''}\nConverted to ${invoiceNumber}`.trim() },
    })

    return NextResponse.json({ invoice }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
