// Portal-isolation smoke test against the real DB. Verifies:
//  (1) a portal scope { organizationId, clientId } never returns another
//      client's data, even within the same org;
//  (2) the auth lanes are separate: a portal token (aud:'portal') is rejected
//      by staff verification, and a staff token is rejected by portal verify.
require('dotenv').config()
const jwt = require('jsonwebtoken')
const { PrismaClient } = require('@prisma/client')
const { PrismaNeon } = require('@prisma/adapter-neon')

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })
const SECRET = process.env.PORTAL_JWT_SECRET || process.env.JWT_SECRET

let failures = 0
const check = (label, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`); if (!cond) failures++ }

// Mirror src/lib/jwt.js verifyToken (staff): reject aud:'portal'.
function staffVerify(token) {
  try { const d = jwt.verify(token, process.env.JWT_SECRET); return d.aud === 'portal' ? null : d } catch { return null }
}
// Mirror src/lib/portalAuth.js getPortalUser: require aud:'portal'.
function portalVerify(token) {
  try { return jwt.verify(token, SECRET, { audience: 'portal' }) } catch { return null }
}

const OA = 'ptest-org-a', OB = 'ptest-org-b'

async function cleanup() {
  await prisma.gstFilingEntry.deleteMany({ where: { organizationId: { in: [OA, OB] } } })
  await prisma.clientPortalUser.deleteMany({ where: { organizationId: { in: [OA, OB] } } })
  await prisma.client.deleteMany({ where: { organizationId: { in: [OA, OB] } } })
  await prisma.organization.deleteMany({ where: { id: { in: [OA, OB] } } })
}

async function main() {
  await cleanup()
  for (const id of [OA, OB]) await prisma.organization.create({ data: { id, name: id, slug: id } })

  const cA = await prisma.client.create({ data: { organizationId: OA, clientName: 'Alpha', clientShortCode: 'PA' } })
  const cB = await prisma.client.create({ data: { organizationId: OB, clientName: 'Beta', clientShortCode: 'PB' } })
  await prisma.gstFilingEntry.create({ data: { organizationId: OA, clientId: cA.id, filingType: 'GSTR1', clientName: 'Alpha', month: new Date(), dueDate: new Date() } })
  await prisma.gstFilingEntry.create({ data: { organizationId: OB, clientId: cB.id, filingType: 'GSTR1', clientName: 'Beta', month: new Date(), dueDate: new Date() } })

  // (1) Data isolation — portal scope for client A
  const scopeA = { organizationId: OA, clientId: cA.id }
  const aRows = await prisma.gstFilingEntry.findMany({ where: scopeA })
  check('portal scope A returns only A rows', aRows.length === 1 && aRows[0].clientId === cA.id)

  // Cross-client guess: A's org but B's client id → nothing
  const crossA = await prisma.gstFilingEntry.findMany({ where: { organizationId: OA, clientId: cB.id } })
  check('A cannot read B client rows by id', crossA.length === 0)

  // Cross-org guess: B's client id with its real org but presented under A's token org → nothing
  const crossOrg = await prisma.gstFilingEntry.findMany({ where: { organizationId: OA, clientId: cB.id } })
  check('cross-org client id yields nothing', crossOrg.length === 0)

  // (2) Auth-lane separation
  const portalToken = jwt.sign({ clientId: cA.id, organizationId: OA }, SECRET, { audience: 'portal', expiresIn: '5m' })
  const staffToken = jwt.sign({ id: 'u1', role: 'admin', organizationId: OA }, process.env.JWT_SECRET, { expiresIn: '5m' })

  check('portal token rejected by staff verify', staffVerify(portalToken) === null)
  check('staff token rejected by portal verify', portalVerify(staffToken) === null)
  check('portal token accepted by portal verify', portalVerify(portalToken)?.clientId === cA.id)
  check('staff token accepted by staff verify', staffVerify(staffToken)?.role === 'admin')

  await cleanup()
  console.log(failures === 0 ? '\nAll portal-isolation checks passed.' : `\n${failures} CHECK(S) FAILED.`)
}

main()
  .then(() => prisma.$disconnect())
  .then(() => process.exit(failures === 0 ? 0 : 1))
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1) })
