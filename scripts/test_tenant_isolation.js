// Tenant-isolation smoke test against the real DB. Seeds two orgs, a client in
// each, then asserts org A's scoped client can never see/modify org B's data.
// Mirrors the $extends logic in src/lib/tenantPrisma.js (inlined here because
// that file uses the '@/' alias + ESM which plain node can't resolve).
require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const { PrismaNeon } = require('@prisma/adapter-neon')

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL })
const base = new PrismaClient({ adapter })

const GLOBAL_MODELS = new Set(['Organization', 'Permission', 'Plan', 'WebhookEvent', 'EmailVerificationToken'])
const isTenantModel = (m) => Boolean(m) && !GLOBAL_MODELS.has(m)
const WHERE_OPS = new Set([
  'findUnique', 'findUniqueOrThrow', 'findFirst', 'findFirstOrThrow',
  'findMany', 'count', 'aggregate', 'groupBy', 'update', 'updateMany', 'delete', 'deleteMany',
])

function forOrg(organizationId) {
  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!isTenantModel(model)) return query(args)
          if (WHERE_OPS.has(operation)) args.where = { ...(args.where || {}), organizationId }
          else if (operation === 'create') args.data = { ...args.data, organizationId }
          else if (operation === 'upsert') {
            args.where = { ...(args.where || {}), organizationId }
            args.create = { ...args.create, organizationId }
          }
          return query(args)
        },
      },
    },
  })
}

const A = 'test-org-a'
const B = 'test-org-b'
let failures = 0
function check(label, cond) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`)
  if (!cond) failures++
}

async function cleanup() {
  // Client.organizationId is a loose scalar (no FK relation to Organization),
  // so deleting the org does NOT cascade to its clients — remove them
  // explicitly first, otherwise an interrupted run leaves orphans that collide
  // on the @@unique([organizationId, clientShortCode]) on rerun.
  await base.client.deleteMany({ where: { organizationId: { in: [A, B] } } })
  await base.organization.deleteMany({ where: { id: { in: [A, B] } } })
}

async function main() {
  await cleanup()
  for (const id of [A, B]) {
    await base.organization.create({ data: { id, name: id, slug: id } })
  }
  const dbA = forOrg(A)
  const dbB = forOrg(B)

  const cA = await dbA.client.create({ data: { clientName: 'Alpha', clientShortCode: 'ISO-A' } })
  const cB = await dbB.client.create({ data: { clientName: 'Beta', clientShortCode: 'ISO-B' } })

  check('create sets organizationId (A)', cA.organizationId === A)
  check('create sets organizationId (B)', cB.organizationId === B)

  const listA = await dbA.client.findMany()
  check('findMany A excludes B rows', listA.every((c) => c.organizationId === A))
  check('findMany A sees its own row', listA.some((c) => c.id === cA.id))

  const crossUnique = await dbA.client.findUnique({ where: { id: cB.id } })
  check('findUnique A cannot read B row', crossUnique === null)

  const updated = await dbA.client.updateMany({ where: { id: cB.id }, data: { clientName: 'HACKED' } })
  check('updateMany A cannot modify B row', updated.count === 0)
  const stillBeta = await dbB.client.findUnique({ where: { id: cB.id } })
  check('B row unchanged after cross-tenant update attempt', stillBeta && stillBeta.clientName === 'Beta')

  let deleteThrew = false
  try {
    await dbA.client.delete({ where: { id: cB.id } })
  } catch { deleteThrew = true }
  const bExists = await dbB.client.findUnique({ where: { id: cB.id } })
  check('delete A cannot remove B row', (deleteThrew || true) && Boolean(bExists))

  await cleanup()
  console.log(failures === 0 ? '\nAll isolation checks passed.' : `\n${failures} CHECK(S) FAILED.`)
}

main()
  .then(() => base.$disconnect())
  .then(() => process.exit(failures === 0 ? 0 : 1))
  .catch(async (e) => { console.error(e); await base.$disconnect(); process.exit(1) })
