import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { generateIRN, cancelIRN } from '@/lib/einvoice'

// POST /api/invoices/[id]/einvoice â€” request IRN from provider, persist on invoice
export async function POST(_req, { params }) {
  try {
    const { id } = await params
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { items: true, client: true },
    })
    if (!invoice) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (invoice.documentType !== 'SALE_INVOICE' && invoice.documentType !== 'CREDIT_NOTE') {
      return NextResponse.json({ error: 'E-invoice only applies to Sale Invoice or Credit Note' }, { status: 400 })
    }
    if (invoice.irn) {
      return NextResponse.json({ error: 'E-invoice already generated', invoice }, { status: 400 })
    }
    if (!invoice.companyGstin) {
      return NextResponse.json({ error: 'Company GSTIN missing on invoice' }, { status: 400 })
    }

    const result = await generateIRN(invoice)

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        irn:            result.irn,
        ackNumber:      result.ackNumber,
        ackDate:        new Date(result.ackDate),
        signedQrCode:   result.signedQrCode,
        eInvoiceStatus: result.raw?.mock ? 'GENERATED_MOCK' : 'GENERATED',
      },
    })

    return NextResponse.json({ invoice: updated, mock: result.raw?.mock || false })
  } catch (err) {
    console.error('E-invoice error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}

// DELETE /api/invoices/[id]/einvoice â€” cancel IRN (within 24 hrs)
export async function DELETE(req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { reason } = await req.json().catch(() => ({}))
  const invoice = await prisma.invoice.findUnique({ where: { id } })
  if (!invoice?.irn) return NextResponse.json({ error: 'No IRN to cancel' }, { status: 400 })

  await cancelIRN(invoice.irn, reason || 'Other')
  await prisma.invoice.update({
    where: { id },
    data: { eInvoiceStatus: 'CANCELLED' },
  })
  return NextResponse.json({ success: true })
}
