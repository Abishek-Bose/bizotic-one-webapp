import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// Variant pairs that should never coexist for the same gstNo+month.
// A GSTIN is either Regular OR QRMP, never both.
const VARIANT_GROUPS = [
  ['GSTR1', 'GSTR1_QRMP'],
  ['GSTR3B', 'GSTR3B_QRMP'],
]

// Score a row by how much real information it carries; the highest-score row
// wins when we collapse a duplicate set. Ties are broken by most recent
// updatedAt, then by preferring the QRMP variant (more specific).
function scoreRow(r) {
  let s = 0
  if (r.firmName) s += 4
  if (r.arn) s += 3
  if (r.filedDate) s += 2
  if (r.status === 'FILED') s += 1
  if (r.clientName && r.clientName !== r.gstNo) s += 1
  return s
}

// Pick the row to keep, then merge fields from the losers into it (so we don't
// drop ARN / firmName etc. just because the "winner" was missing them).
function pickWinner(rows) {
  const sorted = [...rows].sort((a, b) => {
    const ds = scoreRow(b) - scoreRow(a)
    if (ds !== 0) return ds
    const dt = (b.updatedAt?.getTime?.() || 0) - (a.updatedAt?.getTime?.() || 0)
    if (dt !== 0) return dt
    // Final tiebreak: prefer QRMP variant.
    const aQ = a.filingType.endsWith('_QRMP') ? 1 : 0
    const bQ = b.filingType.endsWith('_QRMP') ? 1 : 0
    return bQ - aQ
  })
  const winner = sorted[0]
  const losers = sorted.slice(1)
  const merged = { ...winner }
  for (const l of losers) {
    if (!merged.firmName && l.firmName) merged.firmName = l.firmName
    if (!merged.arn && l.arn) merged.arn = l.arn
    if (!merged.filedDate && l.filedDate) merged.filedDate = l.filedDate
    if (!merged.mobileNo && l.mobileNo) merged.mobileNo = l.mobileNo
    if (!merged.clientId && l.clientId) merged.clientId = l.clientId
    if (!merged.accountingClientId && l.accountingClientId) merged.accountingClientId = l.accountingClientId
    if ((!merged.clientName || merged.clientName === merged.gstNo) && l.clientName && l.clientName !== l.gstNo) {
      merged.clientName = l.clientName
    }
    // Promote to FILED if any sibling was FILED.
    if (merged.status !== 'FILED' && l.status === 'FILED') merged.status = 'FILED'
    if (!merged.notes && l.notes) merged.notes = l.notes
  }
  return { winner, losers, merged }
}

// POST /api/gst-filings/dedupe
// Body (optional): { gstin?: string, dryRun?: boolean }
// Collapses duplicate variant pairs (Regular vs QRMP at same gstNo+month) into a
// single row, preserving the most-complete data. Returns counts + per-group detail.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json().catch(() => ({}))
    const { gstin, dryRun = false } = body

    const where = { filingType: { in: VARIANT_GROUPS.flat() } }
    if (gstin) where.gstNo = gstin.trim().toUpperCase()

    const rows = await prisma.gstFilingEntry.findMany({ where })

    // Group by (gstNo, base-type, month-ms). Anything with >1 row is a duplicate set.
    const buckets = new Map()
    for (const r of rows) {
      if (!r.gstNo) continue
      const base = r.filingType.replace(/_QRMP$/, '')
      const key = `${r.gstNo}|${base}|${r.month.getTime()}`
      const list = buckets.get(key) || []
      list.push(r)
      buckets.set(key, list)
    }

    const groups = []
    let deletedCount = 0
    let mergedCount = 0

    for (const [key, list] of buckets) {
      if (list.length < 2) continue
      const { winner, losers, merged } = pickWinner(list)

      groups.push({
        key,
        keptId: winner.id,
        keptVariant: winner.filingType,
        deletedIds: losers.map(l => l.id),
      })

      if (dryRun) continue

      // Apply the merge to the winner first, then delete losers.
      await prisma.gstFilingEntry.update({
        where: { id: winner.id },
        data: {
          firmName: merged.firmName,
          arn: merged.arn,
          filedDate: merged.filedDate,
          mobileNo: merged.mobileNo,
          clientId: merged.clientId,
          accountingClientId: merged.accountingClientId,
          clientName: merged.clientName,
          status: merged.status,
          notes: merged.notes,
        },
      })
      mergedCount++

      const result = await prisma.gstFilingEntry.deleteMany({
        where: { id: { in: losers.map(l => l.id) } },
      })
      deletedCount += result.count
    }

    return NextResponse.json({
      gstin: gstin || null,
      dryRun,
      totalScanned: rows.length,
      duplicateGroups: groups.length,
      mergedCount,
      deletedCount,
      groups,
    })
  } catch (err) {
    console.error('POST /api/gst-filings/dedupe error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
