// One-shot dedupe of GstFilingEntry variant duplicates.
// Run with: node scripts/dedupe-gst-filings.js [--dry-run] [--gstin=10ENMPK5851A2ZB]
//
// Collapses pairs where the same (gstNo, base filingType, month) has BOTH
// a Regular and a QRMP variant — keeps the row with the most data, merges
// missing fields from the loser into it, then deletes the loser.

import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaNeon } from '@prisma/adapter-neon'

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const VARIANT_GROUPS = [
  ['GSTR1', 'GSTR1_QRMP'],
  ['GSTR3B', 'GSTR3B_QRMP'],
]

function scoreRow(r) {
  let s = 0
  if (r.firmName) s += 4
  if (r.arn) s += 3
  if (r.filedDate) s += 2
  if (r.status === 'FILED') s += 1
  if (r.clientName && r.clientName !== r.gstNo) s += 1
  return s
}

function pickWinner(rows) {
  const sorted = [...rows].sort((a, b) => {
    const ds = scoreRow(b) - scoreRow(a)
    if (ds !== 0) return ds
    const dt = (b.updatedAt?.getTime?.() || 0) - (a.updatedAt?.getTime?.() || 0)
    if (dt !== 0) return dt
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
    if (merged.status !== 'FILED' && l.status === 'FILED') merged.status = 'FILED'
    if (!merged.notes && l.notes) merged.notes = l.notes
  }
  return { winner, losers, merged }
}

async function main() {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const gstinArg = args.find(a => a.startsWith('--gstin='))
  const gstinFilter = gstinArg ? gstinArg.split('=')[1].toUpperCase() : null

  const where = { filingType: { in: VARIANT_GROUPS.flat() } }
  if (gstinFilter) where.gstNo = gstinFilter

  console.log(`Scanning${gstinFilter ? ` for GSTIN ${gstinFilter}` : ''}…`)
  const rows = await prisma.gstFilingEntry.findMany({ where })
  console.log(`  ${rows.length} variant rows total`)

  const buckets = new Map()
  for (const r of rows) {
    if (!r.gstNo) continue
    const base = r.filingType.replace(/_QRMP$/, '')
    const key = `${r.gstNo}|${base}|${r.month.toISOString().slice(0, 7)}`
    const list = buckets.get(key) || []
    list.push(r)
    buckets.set(key, list)
  }

  const dupeGroups = [...buckets.entries()].filter(([, list]) => list.length > 1)
  console.log(`  ${dupeGroups.length} duplicate group(s) found`)

  let mergedCount = 0
  let deletedCount = 0

  for (const [key, list] of dupeGroups) {
    const { winner, losers, merged } = pickWinner(list)
    console.log(
      `  • ${key}: keeping ${winner.id} (${winner.filingType}), deleting ${losers.length} (${losers.map(l => l.filingType).join(',')})`,
    )

    if (dryRun) continue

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

  console.log('')
  console.log(dryRun ? 'DRY RUN — nothing was changed.' : `Merged ${mergedCount} row(s); deleted ${deletedCount} duplicate(s).`)
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
