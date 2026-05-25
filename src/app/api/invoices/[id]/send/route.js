import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { generateInvoicePdf } from '@/lib/generatePdf'
import { sendMailWithAttachment } from '@/lib/ses'
import { logBillingActivity } from '@/lib/billingActivity'
import { notify } from '@/lib/notify'
import { invoiceDetailLink } from '@/lib/notificationLinks'

const DOC_TITLES = {
  SALE_INVOICE: 'Invoice',
  ESTIMATE: 'Estimate',
  PROFORMA: 'Proforma Invoice',
  CREDIT_NOTE: 'Credit Note',
}

// POST /api/invoices/[id]/send — Email invoice PDF to client
export async function POST(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    if (!process.env.AWS_REGION || !process.env.SES_FROM_EMAIL) {
      return NextResponse.json({ error: 'Email not configured. Set AWS_REGION and SES_FROM_EMAIL environment variables.' }, { status: 500 })
    }

    const { id } = await params

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: {
        items: { orderBy: { id: 'asc' } },
        client: true,
        payments: true,
        createdBy: { select: { id: true, name: true, role: true } },
      },
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    if (!invoice.client?.email) {
      return NextResponse.json({ error: 'Client has no email address' }, { status: 400 })
    }

    if (user.role === 'bdm' && invoice.createdById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0)
    const balance = Math.round((invoice.grandTotal - totalPaid) * 100) / 100

    // Generate PDF
    const pdfBuffer = await generateInvoicePdf(invoice, totalPaid, balance)
    const filename = `Invoice-${invoice.invoiceNumber.replace(/\//g, '-')}.pdf`
    const docTitle = DOC_TITLES[invoice.documentType] || 'Invoice'

    // Send email via SES
    await sendMailWithAttachment({
      to: invoice.client.email,
      subject: `${docTitle} ${invoice.invoiceNumber} from Bizotic`,
      html: `
        <p>Dear ${invoice.client.clientName},</p>
        <p>Please find attached ${docTitle.toLowerCase()} <strong>${invoice.invoiceNumber}</strong> for ₹${invoice.grandTotal.toFixed(2)}.</p>
        ${balance > 0 ? `<p>Outstanding balance: <strong>₹${balance.toFixed(2)}</strong></p>` : '<p>This invoice has been fully paid.</p>'}
        <p>Thank you for your business.</p>
        <br>
        <p>Best regards,<br>Bizotic Team</p>
      `,
      attachments: [
        {
          filename,
          content: Buffer.from(pdfBuffer),
          contentType: 'application/pdf',
        },
      ],
    })

    // Update status to SENT if currently DRAFT
    if (invoice.status === 'DRAFT') {
      await db.invoice.update({
        where: { id },
        data: { status: 'SENT' },
      })
    }

    await logBillingActivity(
      'INVOICE_SENT',
      `Emailed ${docTitle} ${invoice.invoiceNumber} to ${invoice.client.email}`,
      user.id,
      db
    )

    // Notify the invoice creator that email was sent (if sent by someone else)
    if (invoice.createdById !== user.id) {
      notify({
        scope: 'user',
        recipientId: invoice.createdById,
        organizationId: user.organizationId,
        event: 'INVOICE_SENT',
        context: { invoice: { id, invoiceNumber: invoice.invoiceNumber, grandTotal: invoice.grandTotal, client: { clientName: invoice.client.clientName } } },
      })
    }

    return NextResponse.json({ success: true, message: `Email sent to ${invoice.client.email}` })
  } catch (err) {
    console.error('Email send error:', err)
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }
}
