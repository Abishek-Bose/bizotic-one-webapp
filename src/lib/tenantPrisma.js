// Tenant-scoped Prisma access — the single enforcement choke point for
// multi-tenancy. Handlers call `forOrg(user.organizationId)` instead of the
// raw client; the extension below injects `organizationId` into every query so
// a forgotten `where` clause cannot leak another organization's data.
//
// Relies on Prisma 5+ allowing non-unique filters in the `where` of
// findUnique/update/delete (alongside the unique selector), so the same org
// filter can be applied uniformly across read and write operations.
//
// Limitation: nested relation writes (e.g. `create: { tasks: { create: ... } }`)
// are NOT auto-scoped — set organizationId explicitly on nested data, or create
// the parent first. Most handlers do flat creates.
import prisma from '@/lib/prisma'
import { isTenantModel } from '@/lib/tenantModels'

// Operations whose `args.where` should be org-filtered.
const WHERE_OPS = new Set([
  'findUnique', 'findUniqueOrThrow',
  'findFirst', 'findFirstOrThrow',
  'findMany', 'count', 'aggregate', 'groupBy',
  'update', 'updateMany', 'delete', 'deleteMany',
])

function withOrgWhere(where, organizationId) {
  return { ...(where || {}), organizationId }
}

// Stamp organizationId on nested relation writes (create / createMany) inside a
// `data` payload, recursively. Prisma's query extension only sees the top-level
// model, so nested item rows (e.g. Invoice.items, NetPriceQuote.items) would
// otherwise be written with a null organizationId. Every nested child in this
// schema is a tenant model, so stamping the column is safe.
function stampNestedWrites(data, organizationId) {
  if (!data || typeof data !== 'object') return
  for (const key of Object.keys(data)) {
    const val = data[key]
    if (!val || typeof val !== 'object') continue
    if (val.create) {
      if (Array.isArray(val.create)) {
        val.create.forEach((r) => { if (r && typeof r === 'object') { r.organizationId = organizationId; stampNestedWrites(r, organizationId) } })
      } else if (typeof val.create === 'object') {
        val.create.organizationId = organizationId
        stampNestedWrites(val.create, organizationId)
      }
    }
    if (val.createMany?.data) {
      const rows = Array.isArray(val.createMany.data) ? val.createMany.data : [val.createMany.data]
      rows.forEach((r) => { if (r && typeof r === 'object') r.organizationId = organizationId })
    }
  }
}

const cache = new Map()

export function forOrg(organizationId) {
  if (!organizationId) {
    throw new Error('forOrg() requires an organizationId — refusing to run an unscoped tenant query')
  }
  if (cache.has(organizationId)) return cache.get(organizationId)

  const client = prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!isTenantModel(model)) return query(args)

          if (WHERE_OPS.has(operation)) {
            args.where = withOrgWhere(args.where, organizationId)
            // update / upsert can also carry nested creates in `data`.
            if (args.data) stampNestedWrites(args.data, organizationId)
          } else if (operation === 'create') {
            args.data = { ...args.data, organizationId }
            stampNestedWrites(args.data, organizationId)
          } else if (operation === 'createMany' || operation === 'createManyAndReturn') {
            if (Array.isArray(args.data)) {
              args.data = args.data.map((d) => ({ ...d, organizationId }))
            } else if (args.data) {
              args.data = { ...args.data, organizationId }
            }
          } else if (operation === 'upsert') {
            args.where = withOrgWhere(args.where, organizationId)
            args.create = { ...args.create, organizationId }
            stampNestedWrites(args.create, organizationId)
            if (args.update) stampNestedWrites(args.update, organizationId)
          }

          return query(args)
        },
      },
    },
  })

  cache.set(organizationId, client)
  return client
}

export default forOrg
