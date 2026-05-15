import prisma from '@/lib/prisma'
import { generateInvoiceNumber } from '@/lib/invoiceNumber'
import { calcInvoiceTotals } from '@/lib/gst'

// Best-effort lookup: per-client custom price first (latest NetPriceQuote line for
// this client+item), then fall back to Item master defaults. Returns null if no
// item is mapped to this task category — callers treat that as "skip auto-invoice".
async function resolvePricingForTask(task) {
  if (!task?.category || !task?.clientId) return null

  const item = await prisma.item.findUnique({
    where: { taskCategory: task.category },
  })
  if (!item) return null

  let rate = item.salePrice ?? 0
  let taxPercent = item.taxRate ?? 0
  const priceWithTax = !!item.salePriceWithTax

  // Per-client override: latest NetPriceQuote line for this client+item wins.
  const overrideLine = await prisma.netPriceQuoteItem.findFirst({
    where: {
      itemId: item.id,
      quote: { clientId: task.clientId },
    },
    orderBy: { quote: { createdAt: 'desc' } },
    select: { rate: true, taxPercent: true },
  })
  if (overrideLine) {
    rate = overrideLine.rate ?? rate
    taxPercent = overrideLine.taxPercent ?? taxPercent
  }

  return {
    item,
    rate: Number(rate) || 0,
    taxPercent: Number(taxPercent) || 0,
    priceWithTax,
  }
}

async function buildCompanySnapshot() {
  return (
    (await prisma.companySettings.findFirst({
      where: { isDefault: true },
      orderBy: { createdAt: 'asc' },
    })) ||
    (await prisma.companySettings.findFirst({ orderBy: { createdAt: 'asc' } }))
  )
}

// Creates a PROFORMA invoice for the task. Idempotent — if Invoice.taskId already
// exists, returns the existing invoice instead of erroring on the unique constraint.
// Returns null when there's no item mapping or pricing is zero (silent skip).
export async function generateProformaForTask(task, createdById) {
  if (!task?.id || !task?.clientId) return null

  const existing = await prisma.invoice.findUnique({ where: { taskId: task.id } })
  if (existing) return existing

  const pricing = await resolvePricingForTask(task)
  if (!pricing || pricing.rate <= 0) return null

  const lineInput = [{
    rate: pricing.rate,
    qty: 1,
    taxPercent: pricing.taxPercent,
    priceWithTax: pricing.priceWithTax,
    discountPercent: 0,
    discountAmount: 0,
  }]

  const { subtotal, totalGst, discountTotal, grandTotal, roundOff, itemDetails } =
    calcInvoiceTotals(lineInput, 'CGST_SGST', false)

  const invoiceNumber = await generateInvoiceNumber('PROFORMA')
  const company = await buildCompanySnapshot()

  const calc = itemDetails[0]
  return prisma.invoice.create({
    data: {
      invoiceNumber,
      clientId: task.clientId,
      createdById,
      taskId: task.id,
      documentType: 'PROFORMA',
      status: 'DRAFT',
      gstType: 'CGST_SGST',
      paymentMode: 'credit',
      subtotal,
      totalGst,
      discountTotal,
      grandTotal,
      roundOff,
      invoiceDate: new Date(),
      notes: `Auto-generated from task ${task.category}`,
      logoUrl: company?.logoUrl || null,
      signatureUrl: company?.signatureUrl || null,
      upiQrUrl: company?.upiQrUrl || null,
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
      items: {
        create: [{
          itemId: pricing.item.id,
          description: pricing.item.name,
          hsnCode: pricing.item.hsnCode || null,
          qty: 1,
          unit: null,
          rate: pricing.rate,
          priceWithTax: pricing.priceWithTax,
          discountPercent: 0,
          discountAmount: calc.discount || 0,
          taxPercent: pricing.taxPercent,
          cgst: calc.cgst,
          sgst: calc.sgst,
          igst: calc.igst,
          total: calc.total,
        }],
      },
    },
    include: { items: true },
  })
}

// Converts the task's PROFORMA into a SALE_INVOICE. Mirrors POST /api/invoices/[id]/convert.
// Idempotent — returns existing converted invoice if one already exists; returns null
// when the task has no PROFORMA to convert.
export async function convertProformaForTask(task, createdById) {
  if (!task?.id) return null

  const source = await prisma.invoice.findUnique({
    where: { taskId: task.id },
    include: { items: true, convertedTo: true },
  })
  if (!source) return null
  if (source.documentType === 'SALE_INVOICE') return source
  if (source.convertedTo) return source.convertedTo

  const invoiceNumber = await generateInvoiceNumber('SALE_INVOICE')

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      convertedFromId: source.id,
      clientId: source.clientId,
      createdById,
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
      notes: `Auto-generated on task completion · from ${source.invoiceNumber}`,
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
    include: { items: true },
  })

  // Stock decrement now that goods/services are confirmed sold.
  for (const li of source.items) {
    if (!li.itemId || li.qty <= 0) continue
    await prisma.item.update({
      where: { id: li.itemId },
      data: { stockQty: { decrement: li.qty } },
    })
  }

  await prisma.invoice.update({
    where: { id: source.id },
    data: { notes: `${source.notes || ''}\nConverted to ${invoiceNumber}`.trim() },
  })

  return invoice
}
