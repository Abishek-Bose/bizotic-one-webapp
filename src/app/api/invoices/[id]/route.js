import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { calcInvoiceTotals } from '@/lib/gst'
import { logBillingActivity } from '@/lib/billingActivity'

// GET /api/invoices/[id] â€” Get single invoice with all related data
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            item: { select: { id: true, name: true, hsnCode: true } },
          },
          orderBy: { id: 'asc' },
        },
        client: true,
        payments: { orderBy: { paidAt: 'desc' } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // BDM can only view invoices they created
    if (user.role === 'bdm' && invoice.createdById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Calculate paid amount and balance
    const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0)
    const balance = Math.round((invoice.grandTotal - totalPaid) * 100) / 100

    return NextResponse.json({ invoice, totalPaid, balance })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/invoices/[id] â€” Update a draft invoice (replace line items, recalc totals)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.invoice.findUnique({
      where: { id },
      include: { payments: { select: { amount: true } } },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    if (existing.status === 'CANCELLED') {
      return NextResponse.json({ error: 'Cannot edit a cancelled invoice' }, { status: 400 })
    }

    if (user.role === 'bdm' && existing.createdById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const {
      clientId, gstType, paymentMode, stateOfSupply, invoiceDate, dueDate,
      notes, imageUrl, logoUrl, signatureUrl, upiQrUrl,
      companyName, companyAddress, companyGstin, companyEmail, companyPhone, companyState, companyPan,
      bankName, bankAccountNo, bankIfsc, bankBranch, termsAndConditions,
      items, roundOff: applyRoundOff,
    } = body

    // Build update data for invoice fields
    const data = {}
    if (clientId !== undefined) data.clientId = clientId
    if (gstType !== undefined) data.gstType = gstType
    if (paymentMode !== undefined) data.paymentMode = paymentMode
    if (stateOfSupply !== undefined) data.stateOfSupply = stateOfSupply || null
    if (invoiceDate !== undefined) data.invoiceDate = new Date(invoiceDate)
    if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null
    if (notes !== undefined) data.notes = notes || null
    if (imageUrl !== undefined) data.imageUrl = imageUrl || null
    if (logoUrl !== undefined) data.logoUrl = logoUrl || null
    if (signatureUrl !== undefined) data.signatureUrl = signatureUrl || null
    if (upiQrUrl !== undefined) data.upiQrUrl = upiQrUrl || null
    if (companyName !== undefined) data.companyName = companyName || null
    if (companyAddress !== undefined) data.companyAddress = companyAddress || null
    if (companyGstin !== undefined) data.companyGstin = companyGstin || null
    if (companyEmail !== undefined) data.companyEmail = companyEmail || null
    if (companyPhone !== undefined) data.companyPhone = companyPhone || null
    if (companyState !== undefined) data.companyState = companyState || null
    if (companyPan !== undefined) data.companyPan = companyPan || null
    if (bankName !== undefined) data.bankName = bankName || null
    if (bankAccountNo !== undefined) data.bankAccountNo = bankAccountNo || null
    if (bankIfsc !== undefined) data.bankIfsc = bankIfsc || null
    if (bankBranch !== undefined) data.bankBranch = bankBranch || null
    if (termsAndConditions !== undefined) data.termsAndConditions = termsAndConditions || null

    // If line items provided, replace them and recalculate totals
    if (items && items.length > 0) {
      // Same rate/qty guards as the create path — an edit that zeroes a
      // line would otherwise be the same way an invoice ends up with
      // grandTotal = 0 against existing payments.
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

      const effectiveGstType = gstType || existing.gstType
      const shouldRoundOff = applyRoundOff !== undefined ? applyRoundOff : existing.roundOff !== 0

      const { subtotal, totalGst, grandTotal, roundOff, itemDetails } = calcInvoiceTotals(
        items.map(item => ({
          rate: parseFloat(item.rate),
          qty: parseFloat(item.qty),
          taxPercent: parseFloat(item.taxPercent || 0),
          priceWithTax: item.priceWithTax || false,
        })),
        effectiveGstType,
        shouldRoundOff
      )

      if (!isFinite(grandTotal) || grandTotal <= 0) {
        return NextResponse.json({ error: 'Invoice total must be greater than 0' }, { status: 400 })
      }

      // If existing payments already exceed the new grandTotal, refuse —
      // editing should not retroactively create a negative-due state.
      const existingPaid = (existing.payments || []).reduce((s, p) => s + p.amount, 0)
      if (existingPaid > grandTotal + 0.01) {
        return NextResponse.json(
          { error: `Cannot reduce invoice total below already-received payments (₹${existingPaid.toFixed(2)})` },
          { status: 400 },
        )
      }

      data.subtotal = subtotal
      data.totalGst = totalGst
      data.grandTotal = grandTotal
      data.roundOff = roundOff

      // Editing a paid/partially-paid invoice can shift the total relative to
      // what's already been received, so re-derive the paid status from the
      // existing payments (same thresholds the payment endpoints use). Drafts
      // and unpaid invoices keep their current status.
      if (existing.status !== 'DRAFT' && existingPaid > 0) {
        data.status = existingPaid >= grandTotal - 0.01 ? 'PAID' : 'PARTIALLY_PAID'
      }

      // Delete old line items and create new ones in a transaction
      await db.$transaction([
        db.invoiceItem.deleteMany({ where: { invoiceId: id } }),
        db.invoice.update({
          where: { id },
          data: {
            ...data,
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
                  taxPercent: parseFloat(item.taxPercent || 0),
                  cgst: calc.cgst,
                  sgst: calc.sgst,
                  igst: calc.igst,
                  total: calc.total,
                }
              }),
            },
          },
        }),
      ])
    } else if (Object.keys(data).length > 0) {
      await db.invoice.update({ where: { id }, data })
    }

    // Return updated invoice
    const invoice = await db.invoice.findUnique({
      where: { id },
      include: {
        items: { orderBy: { id: 'asc' } },
        client: { select: { id: true, clientName: true } },
        createdBy: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ invoice })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/invoices/[id] â€” Cancel an invoice (soft delete)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'billing.delete'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.invoice.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    if (existing.status === 'PAID') {
      return NextResponse.json({ error: 'Cannot delete a fully paid invoice' }, { status: 400 })
    }

    if (existing.status === 'CANCELLED') {
      return NextResponse.json({ error: 'Invoice is already cancelled' }, { status: 400 })
    }

    if (user.role === 'bdm' && existing.createdById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Restore stock movement that was applied at creation
    if (existing.documentType === 'SALE_INVOICE' || existing.documentType === 'CREDIT_NOTE') {
      const sign = existing.documentType === 'CREDIT_NOTE' ? -1 : 1
      const lineItems = await db.invoiceItem.findMany({ where: { invoiceId: id, itemId: { not: null } } })
      for (const li of lineItems) {
        await db.item.update({
          where: { id: li.itemId },
          data: { stockQty: { increment: sign * li.qty } },
        })
      }
    }

    // Drafts are not real business documents — wipe them. Non-drafts get the
    // accounting-correct soft cancel (status → CANCELLED) so they remain in
    // the audit trail with a sequenced invoice number.
    if (existing.status === 'DRAFT') {
      await db.$transaction([
        db.payment.deleteMany({ where: { invoiceId: id } }),
        db.invoiceItem.deleteMany({ where: { invoiceId: id } }),
        db.invoice.delete({ where: { id } }),
      ])
      await logBillingActivity('INVOICE_DELETED', `Deleted draft ${existing.invoiceNumber}`, user.id, db)
      return NextResponse.json({ success: true, deleted: true, message: 'Draft deleted' })
    }

    await db.invoice.update({
      where: { id },
      data: { status: 'CANCELLED' },
    })

    await logBillingActivity('INVOICE_CANCELLED', `Cancelled invoice ${existing.invoiceNumber}`, user.id, db)

    return NextResponse.json({ success: true, deleted: false, message: 'Invoice cancelled' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
