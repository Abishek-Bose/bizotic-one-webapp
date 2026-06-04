import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { generateInvoiceNumber } from '@/lib/invoiceNumber'
import { calcInvoiceTotals } from '@/lib/gst'
import { logBillingActivity } from '@/lib/billingActivity'
import { notify } from '@/lib/notify'
import { notifyAdmins } from '@/lib/notifications'
import { isAdmin } from '@/lib/roles'

// GET /api/invoices — List invoices (new Invoice model)
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    if (!(await userHasPermission(user, 'billing.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const documentType = searchParams.get('documentType')
    const clientId = searchParams.get('clientId')
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '15', 10)

    const where = {}

    if (status) where.status = status
    if (documentType) where.documentType = documentType
    if (clientId) where.clientId = clientId

    if (from || to) {
      where.invoiceDate = {}
      if (from) where.invoiceDate.gte = new Date(from)
      if (to) where.invoiceDate.lte = new Date(to + 'T23:59:59.999Z')
    }

    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search } },
        { client: { clientName: { contains: search } } },
      ]
    }

    // Non-admin sees only invoices they created. Admin/sub-admin see all.
    if (!isAdmin(user)) {
      where.createdById = user.id
    }

    const [invoices, total] = await Promise.all([
      db.invoice.findMany({
        where,
        include: {
          client: { select: { id: true, clientName: true, clientShortCode: true } },
          createdBy: { select: { id: true, name: true } },
          payments: { select: { amount: true } },
          convertedTo: { select: { id: true, invoiceNumber: true, invoiceDate: true } },
          _count: { select: { items: true, payments: true } },
        },
        orderBy: { invoiceDate: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.invoice.count({ where }),
    ])

    const enriched = invoices.map(inv => {
      const paidAmount = inv.payments.reduce((sum, p) => sum + p.amount, 0)
      const dueAmount = Math.round((inv.grandTotal - paidAmount) * 100) / 100
      return { ...inv, paidAmount, dueAmount }
    })

    return NextResponse.json({ invoices: enriched, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/invoices — Create a new invoice with line items
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    if (!(await userHasPermission(user, 'billing.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const {
      clientId, documentType = 'SALE_INVOICE', gstType = 'CGST_SGST',
      paymentMode = 'credit', stateOfSupply, invoiceDate, dueDate,
      notes, imageUrl, logoUrl, signatureUrl, upiQrUrl,
      companyName, companyAddress, companyGstin, companyEmail, companyPhone, companyState, companyPan,
      bankName, bankAccountNo, bankIfsc, bankBranch, termsAndConditions,
      items, roundOff: applyRoundOff = false,
      receivedAmount,
      template = 'modern', language = 'en',
    } = body

    if (!clientId) {
      return NextResponse.json({ error: 'clientId is required' }, { status: 400 })
    }

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'At least one line item is required' }, { status: 400 })
    }

    // Reject items with non-positive rate or qty. Without this, an invoice
    // can be saved with grandTotal = 0, payments can still be recorded
    // against it, and the bill list ends up showing total ₹0 / paid ₹X /
    // due −₹X, which is the exact bug this guards against.
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      const rate = parseFloat(it.rate)
      const qty = parseFloat(it.qty)
      if (!isFinite(rate) || rate <= 0) {
        return NextResponse.json({ error: `Line ${i + 1}: rate must be greater than 0` }, { status: 400 })
      }
      if (!isFinite(qty) || qty <= 0) {
        return NextResponse.json({ error: `Line ${i + 1}: qty must be greater than 0` }, { status: 400 })
      }
    }

    // Verify client exists
    const client = await db.client.findUnique({ where: { id: clientId } })
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    // Calculate totals
    const { subtotal, totalGst, discountTotal, grandTotal, roundOff, itemDetails } = calcInvoiceTotals(
      items.map(item => ({
        rate: parseFloat(item.rate),
        qty: parseFloat(item.qty),
        taxPercent: parseFloat(item.taxPercent || 0),
        priceWithTax: item.priceWithTax || false,
        discountPercent: parseFloat(item.discountPercent || 0),
        discountAmount: parseFloat(item.discountAmount || 0),
      })),
      gstType,
      applyRoundOff
    )

    // Final guard: refuse to save a zero/negative invoice even if the
    // per-line check let something through (NaN propagation, full-line
    // discount, etc.). Combined with the per-item rate/qty check above,
    // this is what stops the "Total ₹0 / Paid ₹X / Due −₹X" data state.
    if (!isFinite(grandTotal) || grandTotal <= 0) {
      return NextResponse.json({ error: 'Invoice total must be greater than 0' }, { status: 400 })
    }

    // Generate invoice number
    const invoiceNumber = await generateInvoiceNumber(documentType, db)

    // Load default company profile as fallback for any missing fields
    const companySettings = await db.companySettings.findFirst({
      where: { isDefault: true },
      orderBy: { createdAt: 'asc' },
    }) || await db.companySettings.findFirst({ orderBy: { createdAt: 'asc' } })

    const invoice = await db.invoice.create({
      data: {
        invoiceNumber,
        clientId,
        createdById: user.id,
        documentType,
        status: body.status === 'SENT' ? 'SENT' : 'DRAFT',
        gstType,
        paymentMode,
        template,
        language,
        stateOfSupply: stateOfSupply || null,
        subtotal,
        totalGst,
        discountTotal,
        grandTotal,
        roundOff,
        invoiceDate: invoiceDate ? new Date(invoiceDate) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
        notes: notes || null,
        imageUrl: imageUrl || null,
        logoUrl: logoUrl || companySettings?.logoUrl || null,
        signatureUrl: signatureUrl || companySettings?.signatureUrl || null,
        upiQrUrl: upiQrUrl || companySettings?.upiQrUrl || null,
        companyName: companyName || companySettings?.companyName || null,
        companyAddress: companyAddress || companySettings?.companyAddress || null,
        companyGstin: companyGstin || companySettings?.companyGstin || null,
        companyEmail: companyEmail || companySettings?.companyEmail || null,
        companyPhone: companyPhone || companySettings?.companyPhone || null,
        companyState: companyState || companySettings?.companyState || null,
        companyPan: companyPan || companySettings?.companyPan || null,
        bankName: bankName || companySettings?.bankName || null,
        bankAccountNo: bankAccountNo || companySettings?.bankAccountNo || null,
        bankIfsc: bankIfsc || companySettings?.bankIfsc || null,
        bankBranch: bankBranch || companySettings?.bankBranch || null,
        termsAndConditions: termsAndConditions || companySettings?.termsAndConditions || null,
        items: {
          create: items.map((item, idx) => {
            const calc = itemDetails[idx]
            return {
              itemId: item.itemId || null,
              description: item.description || item.name || '',
              hsnCode: item.hsnCode || null,
              qty: parseFloat(item.qty),
              unit: item.unit || null,
              rate: parseFloat(item.rate),
              priceWithTax: item.priceWithTax || false,
              discountPercent: parseFloat(item.discountPercent || 0),
              discountAmount: calc.discount || 0,
              taxPercent: parseFloat(item.taxPercent || 0),
              cgst: calc.cgst,
              sgst: calc.sgst,
              igst: calc.igst,
              total: calc.total,
            }
          }),
        },
      },
      include: {
        items: true,
        client: { select: { id: true, clientName: true } },
        createdBy: { select: { id: true, name: true } },
      },
    })

    // Stock movement: SALE_INVOICE decrements, CREDIT_NOTE increments. Other doc types are non-binding.
    if (documentType === 'SALE_INVOICE' || documentType === 'CREDIT_NOTE') {
      const sign = documentType === 'CREDIT_NOTE' ? 1 : -1
      for (const it of items) {
        if (!it.itemId) continue
        const qty = parseFloat(it.qty) || 0
        if (qty <= 0) continue
        await db.item.update({
          where: { id: it.itemId },
          data: { stockQty: { increment: sign * qty } },
        })
      }
    }

    // Create initial payment if received amount is provided. Cap at the
    // invoice total so a user typing 5000 into the "received" box on a
    // 1000-rupee invoice doesn't leave a negative-due row behind. The
    // /api/payments endpoint already rejects this; mirror it here so the
    // create form is consistent.
    if (receivedAmount && receivedAmount > 0) {
      const cappedReceived = Math.min(parseFloat(receivedAmount), grandTotal)
      await db.payment.create({
        data: {
          invoiceId: invoice.id,
          clientId,
          amount: cappedReceived,
          mode: paymentMode,
          direction: 'PAYMENT_IN',
          description: 'Initial payment on invoice creation',
          paidAt: invoiceDate ? new Date(invoiceDate) : new Date(),
        },
      })

      // Update invoice status based on payment
      const newStatus = cappedReceived >= grandTotal ? 'PAID' : 'PARTIALLY_PAID'
      await db.invoice.update({
        where: { id: invoice.id },
        data: { status: newStatus },
      })
      invoice.status = newStatus
    }

    await logBillingActivity(
      'INVOICE_CREATED',
      `Created ${documentType} ${invoiceNumber} for ₹${grandTotal.toFixed(2)}`,
      user.id,
      db
    )

    // Notify admins. Title and type vary per documentType so the bell reads
    // as "Created an estimate" / "Created a proforma invoice" etc.
    const docMeta = {
      SALE_INVOICE:      { type: 'INVOICE_CREATED',          title: 'Created a sale invoice' },
      ESTIMATE:          { type: 'ESTIMATE_CREATED',         title: 'Created an estimate' },
      PROFORMA:          { type: 'PROFORMA_CREATED',         title: 'Created a proforma invoice' },
      SALE_ORDER:        { type: 'SALE_ORDER_CREATED',       title: 'Created a sale order' },
      DELIVERY_CHALLAN:  { type: 'DELIVERY_CHALLAN_CREATED', title: 'Created a delivery challan' },
      CREDIT_NOTE:       { type: 'CREDIT_NOTE_CREATED',      title: 'Created a credit note' },
      PAYMENT_IN:        { type: 'PAYMENT_IN_CREATED',       title: 'Recorded a payment received' },
    }
    const meta = docMeta[documentType] || { type: 'INVOICE_CREATED', title: 'Created a billing document' }
    await notifyAdmins({
      actorId: user.id,
      type: meta.type,
      title: meta.title,
      message: `${invoiceNumber} for ${client.clientName} — ₹${grandTotal.toFixed(2)}`,
      link: '/admin/billing',
    })

    return NextResponse.json({ invoice }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
