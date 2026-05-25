import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { searchGstin } from '@/lib/mastersIndia'

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9][A-Z][0-9A-Z]$/

const ALLOWED_TYPES = new Set([
  'GSTR1', 'GSTR1_QRMP', 'GSTR3B', 'GSTR3B_QRMP',
  'GST_COMPOSITION', 'GSTR9', 'GSTR9C', 'TDS_GST',
])

// A "variant pair" is a base type and its QRMP twin. A row in either variant at
// the same gstNo+month is treated as a duplicate during import — we update the
// existing row to the new variant rather than creating a second copy.
const VARIANT_GROUP = {
  GSTR1:       ['GSTR1', 'GSTR1_QRMP'],
  GSTR1_QRMP:  ['GSTR1', 'GSTR1_QRMP'],
  GSTR3B:      ['GSTR3B', 'GSTR3B_QRMP'],
  GSTR3B_QRMP: ['GSTR3B', 'GSTR3B_QRMP'],
}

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
    const db = forOrg(user.organizationId)

    const { gstin, entries } = await req.json().catch(() => ({}))
    if (!gstin || !Array.isArray(entries) || entries.length === 0) {
      return NextResponse.json({ error: 'gstin and entries[] are required' }, { status: 400 })
    }

    // Resolve client context from gstin — accounting client first (source of truth
    // for this section), then CRM client.
    const ac = await db.accountingClient.findFirst({
      where: { gstin },
      select: { id: true, clientName: true, phone: true },
    })
    const crm = ac
      ? null
      : await db.client.findFirst({
          where: { gstin },
          select: { id: true, clientName: true, phone: true },
        })
    const accountingClientId = ac?.id || null
    const clientId = crm?.id || null
    const mobileNo = ac?.phone || crm?.phone || null

    // Best-effort taxpayer lookup so newly-created rows show the legal name
    // instead of the bare GSTIN. Skip silently if subscription doesn't include
    // the search API or the GSTIN is unknown to the portal.
    let portalLegalName = null
    let portalTradeName = null
    if (GSTIN_RE.test(gstin)) {
      try {
        const tp = await searchGstin(gstin, { organizationId: user.organizationId, userId: user.id })
        portalLegalName = tp?.lgnm || null
        portalTradeName = tp?.tradeNam || tp?.tradenam || null
      } catch (err) {
        if (err.code !== 'MASTERSINDIA_NOT_SUBSCRIBED' && err.code !== 'MASTERSINDIA_NO_RECORDS') {
          console.warn('[create-unmatched] searchGstin failed:', err.message)
        }
      }
    }
    // clientName = Legal Name; firmName = Trade Name. Never store the GSTIN as
    // either — fall back to the CRM/accounting record's name first.
    const clientName = ac?.clientName || crm?.clientName || portalLegalName || gstin
    const firmName = portalTradeName || null

    // Backfill older rows on this GSTIN: replace GSTIN-as-clientName with the
    // legal name, and overwrite firmName when it's empty, the GSTIN, or a
    // duplicate of the legal name (legacy bug where firmName was set to lgnm).
    if (portalLegalName || portalTradeName) {
      if (portalLegalName) {
        await db.gstFilingEntry.updateMany({
          where: { gstNo: gstin, OR: [{ clientName: gstin }, { clientName: '' }] },
          data: { clientName: portalLegalName },
        }).catch(() => {})
      }
      if (portalTradeName) {
        const orClauses = [{ firmName: null }, { firmName: '' }, { firmName: gstin }]
        if (portalLegalName) orClauses.push({ firmName: portalLegalName })
        await db.gstFilingEntry.updateMany({
          where: { gstNo: gstin, OR: orClauses },
          data: { firmName: portalTradeName },
        }).catch(() => {})
      }
    }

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

        // Variant-aware lookup: a GSTR1 row blocks GSTR1_QRMP creation (and
        // vice-versa) for the same gstNo+month. If a sibling-variant row
        // exists, convert it in place instead of creating a duplicate.
        const lookupTypes = VARIANT_GROUP[e.filingType] || [e.filingType]
        const existing = await db.gstFilingEntry.findFirst({
          where: { gstNo: gstin, filingType: { in: lookupTypes }, month },
        })

        const filedDate = e.filedDate ? new Date(e.filedDate) : null
        const validFiledDate = filedDate && !Number.isNaN(filedDate.getTime()) ? filedDate : null

        if (existing) {
          // Same variant already filled in — nothing to do.
          if (existing.filingType === e.filingType
              && existing.status === 'FILED'
              && existing.arn === (e.arn || null)) {
            failed.push({ ...e, reason: 'already up-to-date' })
            continue
          }
          const patch = {}
          if (existing.filingType !== e.filingType) {
            patch.filingType = e.filingType
            patch.dueDate = dueDate
          }
          if (existing.status !== 'FILED') patch.status = 'FILED'
          if (validFiledDate && (!existing.filedDate
              || existing.filedDate.getTime() !== validFiledDate.getTime())) {
            patch.filedDate = validFiledDate
          }
          if (e.arn && existing.arn !== e.arn) patch.arn = e.arn
          if (clientName && (!existing.clientName || existing.clientName === gstin || GSTIN_RE.test(existing.clientName))) {
            patch.clientName = clientName
          }
          if (firmName) {
            const wrongFirm =
              !existing.firmName ||
              existing.firmName === gstin ||
              GSTIN_RE.test(existing.firmName) ||
              (portalLegalName && existing.firmName === portalLegalName)
            if (wrongFirm) patch.firmName = firmName
          }
          if (Object.keys(patch).length === 0) {
            failed.push({ ...e, reason: 'already up-to-date' })
            continue
          }
          const row = await db.gstFilingEntry.update({
            where: { id: existing.id },
            data: patch,
          })
          created.push({
            id: row.id,
            filingType: row.filingType,
            month: row.month,
            filedDate: row.filedDate,
            arn: row.arn,
            converted: existing.filingType !== e.filingType,
          })
          continue
        }

        const row = await db.gstFilingEntry.create({
          data: {
            filingType: e.filingType,
            clientId,
            accountingClientId,
            clientName,
            firmName,
            gstNo: gstin,
            mobileNo,
            month,
            dueDate,
            status: 'FILED',
            filedDate: validFiledDate,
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
