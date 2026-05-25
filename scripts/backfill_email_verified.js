// One-time backfill: mark legacy users as emailVerified.
//
// Sprint 1 adds an email-verification gate to /api/auth/login. Org owners
// who signed up BEFORE this gate existed and completed onboarding
// (organization.onboardedAt IS NOT NULL) would otherwise be locked out.
// This script flips their emailVerified flag so the new gate doesn't
// strand existing accounts.
//
// Run once, after the migration and before deploying the login route
// changes:
//   node scripts/backfill_email_verified.js
//
// Idempotent: re-running is a no-op (only updates rows still flagged
// emailVerified = false).

import 'dotenv/config'
import prisma from '../src/lib/prisma.js'

async function main() {
  const users = await prisma.user.findMany({
    where: { emailVerified: false, organizationId: { not: null } },
    select: { id: true, email: true, organizationId: true },
  })

  if (!users.length) {
    console.log('No unverified users to backfill.')
    return
  }

  const orgIds = [...new Set(users.map(u => u.organizationId))]
  const onboardedOrgs = await prisma.organization.findMany({
    where: { id: { in: orgIds }, onboardedAt: { not: null } },
    select: { id: true },
  })
  const onboardedSet = new Set(onboardedOrgs.map(o => o.id))

  const toUpdate = users.filter(u => onboardedSet.has(u.organizationId))
  if (!toUpdate.length) {
    console.log('No verified candidates found.')
    return
  }

  const result = await prisma.user.updateMany({
    where: { id: { in: toUpdate.map(u => u.id) } },
    data: { emailVerified: true },
  })

  console.log(`Backfilled emailVerified=true for ${result.count} users.`)
  for (const u of toUpdate) console.log(`  ${u.email}`)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
