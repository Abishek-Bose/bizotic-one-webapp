import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { trackReturns, searchGstin, parseRetPrd, parseDof, mapRtnTypeToFilingType } from '@/lib/mastersIndia'

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9][A-Z][0-9A-Z]$/

// Auto-detect whether a GSTIN is on QRMP based on the trackReturns response.
// Regular filers file GSTR3B every month (~12 per FY); QRMP filers file
// GSTR3B once per quarter (≤4 per FY). Returns true=QRMP, false=Regular,
// null=not enough data to decide.
function detectQRMPFromReturns(filedList) {
  const gstr3bMonths = new Set()
  for (const entry of filedList) {
    const t = (entry.rtntype || '').toUpperCase()
    const s = (entry.status || '').toLowerCase()
    if (t === 'GSTR3B' && s === 'filed' && entry.ret_prd) {
      gstr3bMonths.add(entry.ret_prd)
    }
  }
  if (gstr3bMonths.size === 0) return null
  return gstr3bMonths.size <= 4
}

// Map any month in the Indian FY to its quarter-start month (Apr, Jul, Oct, Jan).
// Used to store GSTR3B_QRMP rows against the quarter start, matching how the
// form creates them (Q1 = Apr, Q2 = Jul, ...).
function quarterStartForMonth(date) {
  const m = date.getMonth()
  const y = date.getFullYear()
  let qStart
  if (m >= 3 && m <= 5) qStart = 3       // Q1 Apr–Jun → Apr
  else if (m >= 6 && m <= 8) qStart = 6  // Q2 Jul–Sep → Jul
  else if (m >= 9 && m <= 11) qStart = 9 // Q3 Oct–Dec → Oct
  else qStart = 0                        // Q4 Jan–Mar → Jan
  return new Date(y, qStart, 1)
}

// POST /api/gst-filings/sync
// Body: { gstin, fy, isQRMP? }        → sync returns for an arbitrary GSTIN
//   OR: { accountingClientId, fy, isQRMP? }  → look up gstin from the accounting client
//   OR: { clientId, fy, isQRMP? }            → look up gstin from the CRM client
//
// fy format: "2024-25" (the financial year shown on the GST portal)
// isQRMP: optional override. If omitted, we auto-detect from the GSTR3B
// filing frequency in the portal response (≤4 GSTR3B per FY = QRMP filer,
// >4 = Regular). When QRMP, portal GSTR1/GSTR3B entries are promoted to the
// *_QRMP variant, and GSTR3B months are normalised to the quarter-start
// (matching how the form stores quarterly filings).
//
// For each return in the portal response that we can map to our GstFilingType:
//   - if an entry exists for (gstNo, filingType+QRMP-variant, month): mark FILED + set filedDate + ARN
//   - otherwise: record it in `unmatched` so the user can create it manually
//
// Response: { synced, updated, unmatched: [...], skipped: [...] }
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json().catch(() => ({}))
    const { fy, isQRMP = false } = body
    let { gstin } = body
    const { accountingClientId, clientId } = body

    if (!fy || !/^\d{4}-\d{2}$/.test(fy)) {
      return NextResponse.json({ error: 'fy is required in "YYYY-YY" format (e.g. "2024-25")' }, { status: 400 })
    }

    if (!gstin && accountingClientId) {
      const ac = await db.accountingClient.findUnique({ where: { id: accountingClientId }, select: { gstNo: true } })
      gstin = ac?.gstNo || null
    }
    if (!gstin && clientId) {
      const c = await db.client.findUnique({ where: { id: clientId }, select: { gstin: true } })
      gstin = c?.gstin || null
    }
    if (!gstin) {
      return NextResponse.json({ error: 'gstin could not be resolved' }, { status: 400 })
    }

    let filedList
    try {
      filedList = await trackReturns(gstin, fy, { organizationId: user.organizationId, userId: user.id })
    } catch (err) {
      const status = err.code === 'MASTERSINDIA_CONFIG' ? 500 : 502
      return NextResponse.json({ error: err.message, code: err.code || 'API_ERROR' }, { status })
    }

    // Auto-detect Regular vs QRMP from the GSTR3B filing frequency in the
    // portal data. If detection is inconclusive (no GSTR3B filed yet), fall
    // back to whatever the caller passed.
    const detectedQRMP = detectQRMPFromReturns(filedList)
    const useQRMP = detectedQRMP !== null ? detectedQRMP : !!isQRMP

    // Best-effort taxpayer lookup so we can backfill firmName / clientName on
    // existing rows. If the subscription doesn't include this API, we still
    // proceed with the trackReturns sync — the lookup is purely additive.
    let taxpayer = null
    try {
      taxpayer = await searchGstin(gstin, { organizationId: user.organizationId, userId: user.id })
    } catch (err) {
      if (err.code !== 'MASTERSINDIA_NOT_SUBSCRIBED') {
        console.warn('[gst-filings/sync] searchGstin failed:', err.message)
      }
    }
    // From the portal: lgnm = Legal Name (= our clientName);
    // tradeNam (some payloads send it lowercased) = Trade Name (= our firmName).
    const portalLegalName = taxpayer?.lgnm || null
    const portalTradeName = taxpayer?.tradeNam || taxpayer?.tradenam || null

    const updated = []
    const unmatched = []
    const skipped = []

    for (const entry of filedList) {
      if (entry.status && entry.status.toLowerCase() !== 'filed') {
        skipped.push({ ...entry, reason: 'not filed' })
        continue
      }
      const baseType = mapRtnTypeToFilingType(entry.rtntype)
      if (!baseType) {
        skipped.push({ ...entry, reason: `unsupported rtntype: ${entry.rtntype}` })
        continue
      }
      const portalMonth = parseRetPrd(entry.ret_prd)
      const filedDate = parseDof(entry.dof)
      if (!portalMonth) {
        skipped.push({ ...entry, reason: `bad ret_prd: ${entry.ret_prd}` })
        continue
      }

      // For QRMP filers, promote GSTR1/GSTR3B to the _QRMP variant. GSTR3B is
      // stored against the quarter-start month; GSTR1_QRMP stays monthly to
      // match how the form tracks it (one row per return period).
      let filingType = baseType
      let month = portalMonth
      let typeCandidates
      if (useQRMP && baseType === 'GSTR3B') {
        filingType = 'GSTR3B_QRMP'
        month = quarterStartForMonth(portalMonth)
        typeCandidates = ['GSTR3B_QRMP']
      } else if (useQRMP && baseType === 'GSTR1') {
        filingType = 'GSTR1_QRMP'
        typeCandidates = ['GSTR1_QRMP']
      } else {
        // Regular filer — still match either variant in case historical rows
        // were created as QRMP by mistake.
        typeCandidates = baseType === 'GSTR1'  ? ['GSTR1', 'GSTR1_QRMP']
                       : baseType === 'GSTR3B' ? ['GSTR3B', 'GSTR3B_QRMP']
                       : [baseType]
      }

      const existing = await db.gstFilingEntry.findFirst({
        where: {
          gstNo: gstin,
          filingType: { in: typeCandidates },
          month,
        },
      })

      if (!existing) {
        unmatched.push({
          rtntype: entry.rtntype,
          ret_prd: entry.ret_prd,
          dof: entry.dof,
          arn: entry.arn,
          month: month.toISOString(),
          filingType,
        })
        continue
      }

      const patch = {}
      if (existing.status !== 'FILED') patch.status = 'FILED'
      if (filedDate && (!existing.filedDate || existing.filedDate.getTime() !== filedDate.getTime())) {
        patch.filedDate = filedDate
      }
      if (entry.arn && existing.arn !== entry.arn) patch.arn = entry.arn

      // Set clientName from portal Legal Name when ours is missing or is just the GSTIN.
      if (portalLegalName && (!existing.clientName || existing.clientName === gstin || GSTIN_RE.test(existing.clientName))) {
        patch.clientName = portalLegalName
      }
      // Set firmName from portal Trade Name. Also overwrite when our firmName looks
      // wrong — empty, the GSTIN itself, or a duplicate of the legal name (legacy
      // rows where we mistakenly wrote lgnm into firmName).
      if (portalTradeName) {
        const wrongFirm =
          !existing.firmName ||
          existing.firmName === gstin ||
          GSTIN_RE.test(existing.firmName) ||
          (portalLegalName && existing.firmName === portalLegalName)
        if (wrongFirm) patch.firmName = portalTradeName
      }
      // Mobile number isn't returned by Track Returns / Search GSTIN, so we
      // leave existing.mobileNo alone.

      if (Object.keys(patch).length === 0) {
        skipped.push({ ...entry, reason: 'already up-to-date', filingId: existing.id })
        continue
      }

      const saved = await db.gstFilingEntry.update({
        where: { id: existing.id },
        data: patch,
      })
      updated.push({
        id: saved.id,
        filingType: saved.filingType,
        month: saved.month,
        status: saved.status,
        filedDate: saved.filedDate,
        arn: entry.arn,
      })
    }

    return NextResponse.json({
      gstin,
      fy,
      detectedVariant: detectedQRMP === null ? 'unknown' : detectedQRMP ? 'QRMP' : 'Regular',
      usedVariant: useQRMP ? 'QRMP' : 'Regular',
      synced: filedList.length,
      updated,
      unmatched,
      skipped,
    })
  } catch (err) {
    console.error('POST /api/gst-filings/sync error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
