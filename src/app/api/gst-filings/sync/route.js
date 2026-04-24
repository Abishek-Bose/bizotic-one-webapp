import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { trackReturns, parseRetPrd, parseDof, mapRtnTypeToFilingType } from '@/lib/mastersIndia'

// POST /api/gst-filings/sync
// Body: { gstin, fy }                 → sync returns for an arbitrary GSTIN
//   OR: { accountingClientId, fy }    → look up gstin from the accounting client
//   OR: { clientId, fy }              → look up gstin from the CRM client
//
// fy format: "2024-25" (the financial year shown on the GST portal)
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
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json().catch(() => ({}))
    const { fy } = body
    let { gstin } = body
    const { accountingClientId, clientId } = body

    if (!fy || !/^\d{4}-\d{2}$/.test(fy)) {
      return NextResponse.json({ error: 'fy is required in "YYYY-YY" format (e.g. "2024-25")' }, { status: 400 })
    }

    if (!gstin && accountingClientId) {
      const ac = await prisma.accountingClient.findUnique({ where: { id: accountingClientId }, select: { gstNo: true } })
      gstin = ac?.gstNo || null
    }
    if (!gstin && clientId) {
      const c = await prisma.client.findUnique({ where: { id: clientId }, select: { gstin: true } })
      gstin = c?.gstin || null
    }
    if (!gstin) {
      return NextResponse.json({ error: 'gstin could not be resolved' }, { status: 400 })
    }

    let filedList
    try {
      filedList = await trackReturns(gstin, fy)
    } catch (err) {
      const status = err.code === 'MASTERSINDIA_CONFIG' ? 500 : 502
      return NextResponse.json({ error: err.message, code: err.code || 'API_ERROR' }, { status })
    }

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
      const month = parseRetPrd(entry.ret_prd)
      const filedDate = parseDof(entry.dof)
      if (!month) {
        skipped.push({ ...entry, reason: `bad ret_prd: ${entry.ret_prd}` })
        continue
      }

      // Match either the monthly type or the QRMP variant of the same base type.
      const typeCandidates = baseType === 'GSTR1'  ? ['GSTR1', 'GSTR1_QRMP']
                           : baseType === 'GSTR3B' ? ['GSTR3B', 'GSTR3B_QRMP']
                           : [baseType]

      const existing = await prisma.gstFilingEntry.findFirst({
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
          filingType: baseType,
        })
        continue
      }

      const patch = {}
      if (existing.status !== 'FILED') patch.status = 'FILED'
      if (filedDate && (!existing.filedDate || existing.filedDate.getTime() !== filedDate.getTime())) {
        patch.filedDate = filedDate
      }
      if (entry.arn && existing.arn !== entry.arn) patch.arn = entry.arn

      if (Object.keys(patch).length === 0) {
        skipped.push({ ...entry, reason: 'already up-to-date', filingId: existing.id })
        continue
      }

      const saved = await prisma.gstFilingEntry.update({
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
