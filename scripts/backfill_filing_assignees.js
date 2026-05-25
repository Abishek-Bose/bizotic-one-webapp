// Phase 8 — one-shot backfill: for every client-linked GstFilingEntry where
// assignedToId IS NULL, set it to the client's bdmId. Idempotent — re-runs are
// no-ops. Bounded by the natural where-clause, no destructive writes.
//
//   node scripts/backfill_filing_assignees.js          # dry-run (default)
//   node scripts/backfill_filing_assignees.js --apply  # actually update
require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const { PrismaNeon } = require('@prisma/adapter-neon')

const apply = process.argv.includes('--apply')
const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log(apply ? 'APPLY mode — will write updates.' : 'DRY-RUN — pass --apply to commit.')

  // Pull candidates: client-linked, no explicit assignee, client has a bdm.
  const candidates = await prisma.gstFilingEntry.findMany({
    where: { assignedToId: null, clientId: { not: null } },
    select: { id: true, organizationId: true, client: { select: { bdmId: true } } },
  })

  const ready = candidates.filter((c) => c.client?.bdmId)
  console.log(`Found ${candidates.length} unassigned client-linked filings; ${ready.length} have a client.bdmId to copy.`)

  if (!apply) {
    const byOrg = new Map()
    for (const r of ready) {
      const k = r.organizationId || '(none)'
      byOrg.set(k, (byOrg.get(k) || 0) + 1)
    }
    for (const [k, n] of byOrg) console.log(`  org ${k}: ${n}`)
    return
  }

  let updated = 0
  for (const r of ready) {
    await prisma.gstFilingEntry.update({
      where: { id: r.id },
      data: { assignedToId: r.client.bdmId },
    })
    updated++
  }
  console.log(`Updated ${updated} filings.`)
}

main()
  .then(() => prisma.$disconnect())
  .then(() => process.exit(0))
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1) })
