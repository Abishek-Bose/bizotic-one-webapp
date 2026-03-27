import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { generateInvoiceNumber } from '@/lib/invoiceNumber'

// GET /api/cron/generate-recurring — Auto-generate invoices from recurring schedules
export async function GET(req) {
  try {
    // Simple auth via secret key in query param
    const { searchParams } = new URL(req.url)
    const key = searchParams.get('key')

    if (key !== process.env.JWT_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const now = new Date()

    // Find all active recurring schedules where nextDate <= today
    const dueSchedules = await prisma.recurringInvoice.findMany({
      where: {
        active: true,
        nextDate: { lte: now },
      },
      include: {
        invoice: {
          include: {
            items: true,
          },
        },
      },
    })

    let generated = 0

    for (const schedule of dueSchedules) {
      const template = schedule.invoice

      // Generate new invoice number
      const invoiceNumber = await generateInvoiceNumber(template.documentType)

      // Clone the invoice
      const newInvoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          clientId: template.clientId,
          createdById: template.createdById,
          documentType: template.documentType,
          status: 'DRAFT',
          gstType: template.gstType,
          paymentMode: template.paymentMode,
          stateOfSupply: template.stateOfSupply,
          subtotal: template.subtotal,
          totalGst: template.totalGst,
          grandTotal: template.grandTotal,
          roundOff: template.roundOff,
          notes: template.notes,
          invoiceDate: now,
          dueDate: template.dueDate ? calculateDueDate(now, template.invoiceDate, template.dueDate) : null,
          items: {
            create: template.items.map(item => ({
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
      })

      // Calculate the next occurrence date
      const nextDate = calculateNextDate(now, schedule.interval)

      await prisma.recurringInvoice.update({
        where: { id: schedule.id },
        data: {
          lastGenerated: now,
          nextDate,
        },
      })

      generated++
    }

    return NextResponse.json({
      success: true,
      schedulesProcessed: dueSchedules.length,
      invoicesGenerated: generated,
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

function calculateNextDate(fromDate, interval) {
  const next = new Date(fromDate)
  switch (interval) {
    case 'weekly':
      next.setDate(next.getDate() + 7)
      break
    case 'monthly':
      next.setMonth(next.getMonth() + 1)
      break
    case 'quarterly':
      next.setMonth(next.getMonth() + 3)
      break
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1)
      break
  }
  return next
}

function calculateDueDate(newInvoiceDate, originalInvoiceDate, originalDueDate) {
  // Preserve the same gap between invoice date and due date
  const gapMs = new Date(originalDueDate).getTime() - new Date(originalInvoiceDate).getTime()
  return new Date(newInvoiceDate.getTime() + gapMs)
}
