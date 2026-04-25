import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

const ALLOWED_TYPES = new Set([
  'GSTR1', 'GSTR1_QRMP', 'GSTR3B', 'GSTR3B_QRMP',
  'GST_COMPOSITION', 'GSTR9', 'GSTR9C', 'TDS_GST',
])

// Mirrors FILING_CONFIG in src/components/gst-filings/GstFilingFormModal.js.
const DUE_CONFIG = {
  GSTR1:           { mode: 'monthly',   dueDay: 11 },
  GSTR1_QRMP:      { mode: 'monthly',   dueDay: 13 },
  GSTR3B:          { mode: 'monthly',   dueDay: 20 },
  GSTR3B_QRMP:     { mode: 'quarterly', dueDay: 23 },
  GST_COMPOSITION: { mode: 'quarterly', dueDay: 20 },
  GSTR9:           { mode: 'annual',    dueDay: 31, dueMonth: 12 },
  GSTR9C:          { mode: 'annual',    dueDay: 31, dueMonth: 12 },
  TDS_GST:         { mode: 'monthly',   dueDay: 10 },
}

function computeDueDate(monthDate, filingType) {
  const config = DUE_CONFIG[filingType]
  if (!config) return null
  const yyyy = monthDate.getFullYear()
  const mm = monthDate.getMonth() + 1
  if (config.mode === 'annual') {
    const fyEndYear = mm <= 3 ? yyyy : yyyy + 1
    return new Date(fyEndYear, config.dueMonth - 1, config.dueDay)
  }
  const offset = config.mode === 'quarterly' ? 3 : 1
  let dueMonth = mm + offset
  let dueYear = yyyy
  while (dueMonth > 12) { dueMonth -= 12; dueYear += 1 }
  return new Date(dueYear, dueMonth - 1, config.dueDay)
}

// POST /api/gst-filings/sync/create-unmatched
// Body: { gstin, entries: [{ filingType, month (ISO), filedDate (ISO|null), arn }] }
// Creates GstFilingEntry rows for portal-filed returns that aren't tracked yet.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { gstin, entries } = await req.json().catch(() => ({}))
    if (!gstin || !Array.isArray(entries) || entries.length === 0) {
      return NextResponse.json({ error: 'gstin and entries[] are required' }, { status: 400 })
    }

    // Resolve client context from gstin — accounting client first (source of truth
    // for this section), then CRM client, then fall back to the gstin as clientName.
    const ac = await prisma.accountingClient.findFirst({
      where: { gstin },
      select: { id: true, clientName: true, phone: true },
    })
    const crm = ac
      ? null
      : await prisma.client.findFirst({
          where: { gstin },
          select: { id: true, clientName: true, phone: true },
        })
    const clientName = ac?.clientName || crm?.clientName || gstin
    const accountingClientId = ac?.id || null
    const clientId = crm?.id || null
    const mobileNo = ac?.phone || crm?.phone || null

    const created = []
    const failed = []

    for (const e of entries) {
      try {
        if (!ALLOWED_TYPES.has(e.filingType)) {
          failed.push({ ...e, reason: `unsupported filingType: ${e.filingType}` })
          continue
        }
        const month = e.month ? new Date(e.month) : null
        if (!month || Number.isNaN(month.getTime())) {
          failed.push({ ...e, reason: 'invalid month' })
          continue
        }
        const dueDate = computeDueDate(month, e.filingType)
        if (!dueDate) {
          failed.push({ ...e, reason: 'could not compute due date' })
          continue
        }

        // Race guard — another request (or re-click) may have created it already.
        const existing = await prisma.gstFilingEntry.findFirst({
          where: { gstNo: gstin, filingType: e.filingType, month },
          select: { id: true },
        })
        if (existing) {
          failed.push({ ...e, reason: 'already exists' })
          continue
        }

        const filedDate = e.filedDate ? new Date(e.filedDate) : null
        const row = await prisma.gstFilingEntry.create({
          data: {
            filingType: e.filingType,
            clientId,
            accountingClientId,
            clientName,
            gstNo: gstin,
            mobileNo,
            month,
            dueDate,
            status: 'FILED',
            filedDate: filedDate && !Number.isNaN(filedDate.getTime()) ? filedDate : null,
            arn: e.arn || null,
          },
        })
        created.push({
          id: row.id,
          filingType: row.filingType,
          month: row.month,
          filedDate: row.filedDate,
          arn: row.arn,
        })
      } catch (err) {
        failed.push({ ...e, reason: err.message || 'insert failed' })
      }
    }

    return NextResponse.json({ created, failed })
  } catch (err) {
    console.error('POST /api/gst-filings/sync/create-unmatched error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
