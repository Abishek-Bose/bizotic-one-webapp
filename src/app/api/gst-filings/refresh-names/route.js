import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { searchGstin } from '@/lib/mastersIndia'

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9][A-Z][0-9A-Z]$/

// POST /api/gst-filings/refresh-names
// Body: { filingType?: string }  // optional — restrict to a single filingType
//
// For every distinct GSTIN currently in gstFilingEntry, look up the taxpayer
// from the GST portal (Masters India) and overwrite clientName / firmName when
// our stored value is missing, the GSTIN itself, or a wrong duplicate of the
// legal name. Useful for cleaning up rows that were originally created via
// create-unmatched or Excel import without a backing accountingClient record.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json().catch(() => ({}))
    const filingType = body?.filingType || null

    const where = filingType ? { filingType } : {}
    const rows = await db.gstFilingEntry.findMany({
      where: { ...where, gstNo: { not: null } },
      select: { gstNo: true },
    })
    const distinct = Array.from(new Set(
      rows.map(r => String(r.gstNo || '').toUpperCase().trim()).filter(g => GSTIN_RE.test(g)),
    ))

    let updated = 0
    let unchanged = 0
    let lookupFailed = 0
    let portalEmpty = 0
    const failures = []

    // Sequential to respect Masters India rate limits.
    for (const gstin of distinct) {
      let taxpayer = null
      try {
        taxpayer = await searchGstin(gstin, { organizationId: user.organizationId, userId: user.id })
      } catch (err) {
        lookupFailed++
        failures.push({ gstin, error: err?.code || err?.message || 'lookup failed' })
        continue
      }
      if (!taxpayer) {
        portalEmpty++
        continue
      }
      const legal = taxpayer.lgnm || null
      const trade = taxpayer.tradeNam || taxpayer.tradenam || null
      if (!legal && !trade) {
        portalEmpty++
        continue
      }

      // Build the OR clauses describing what counts as a "wrong" stored value.
      const clientNameOr = [{ clientName: '' }, { clientName: gstin }]
      const firmNameOr = [{ firmName: null }, { firmName: '' }, { firmName: gstin }]
      if (legal) firmNameOr.push({ firmName: legal })

      let touched = 0
      if (legal) {
        const r = await db.gstFilingEntry.updateMany({
          where: { gstNo: gstin, OR: clientNameOr },
          data: { clientName: legal },
        })
        touched += r.count
      }
      if (trade) {
        const r = await db.gstFilingEntry.updateMany({
          where: { gstNo: gstin, OR: firmNameOr },
          data: { firmName: trade },
        })
        touched += r.count
      }
      if (touched > 0) updated += touched
      else unchanged++
    }

    return NextResponse.json({
      gstinsScanned: distinct.length,
      rowsUpdated: updated,
      gstinsUnchanged: unchanged,
      portalEmpty,
      lookupFailed,
      failures: failures.slice(0, 20),
    })
  } catch (err) {
    console.error('POST /api/gst-filings/refresh-names error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
