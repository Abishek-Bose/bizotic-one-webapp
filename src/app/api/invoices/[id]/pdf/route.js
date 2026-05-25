import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { generateInvoicePdf } from '@/lib/generatePdf'

// GET /api/invoices/[id]/pdf — Generate and download invoice PDF
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: {
        items: { orderBy: { id: 'asc' } },
        client: true,
        payments: true,
        createdBy: { select: { id: true, name: true } },
      },
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    if (user.role === 'bdm' && invoice.createdById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0)
    const balance = Math.round((invoice.grandTotal - totalPaid) * 100) / 100

    const pdfBuffer = await generateInvoicePdf(invoice, totalPaid, balance)

    const filename = `Invoice-${invoice.invoiceNumber.replace(/\//g, '-')}.pdf`

    return new Response(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (err) {
    console.error('PDF generation error:', err)
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 })
  }
}
