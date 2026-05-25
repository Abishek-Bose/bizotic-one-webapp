// Phase 11 — bootstrap the first platform_owner user against the internal org.
// Idempotent: if a user with the given email already exists with the
// platform_owner role, it's a no-op (otherwise the role is corrected). Also
// pre-seeds the platform_owner Role + RolePermission rows on the internal org
// so userHasPermission('platform.*') returns true after creation.
//
//   node scripts/seed_platform_owner.js <email> <password> <name>
//
// PAUSE before running against live Neon — this grants cross-tenant powers.
require('dotenv').config()
const bcrypt = require('bcryptjs')
const { PrismaClient } = require('@prisma/client')
const { PrismaNeon } = require('@prisma/adapter-neon')

const [, , email, password, ...nameParts] = process.argv
const name = nameParts.join(' ').trim()

if (!email || !password || !name) {
  console.error('Usage: node scripts/seed_platform_owner.js <email> <password> <name>')
  process.exit(1)
}

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const PLATFORM_PERMS = ['platform.view', 'platform.act', 'platform.view_as']

async function ensurePlatformRoleSeeded(internalOrgId) {
  // Ensure each platform permission row exists in the GLOBAL Permission catalog.
  for (const key of PLATFORM_PERMS) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: {
        key,
        label: key === 'platform.view' ? 'Platform: view all customers'
          : key === 'platform.act' ? 'Platform: operate on customers'
          : 'Platform: view-as a customer user',
        module: 'Platform',
      },
    })
  }

  // Ensure the platform_owner Role row exists on the internal org.
  const role = await prisma.role.upsert({
    where: { organizationId_key: { organizationId: internalOrgId, key: 'platform_owner' } },
    update: { label: 'Platform Owner', description: 'Bizotic platform operator — cross-tenant access to all customer firms', isSystem: true },
    create: {
      organizationId: internalOrgId,
      key: 'platform_owner',
      label: 'Platform Owner',
      description: 'Bizotic platform operator — cross-tenant access to all customer firms',
      isSystem: true,
    },
  })

  // Map all platform permissions to that role.
  const perms = await prisma.permission.findMany({ where: { key: { in: PLATFORM_PERMS } } })
  for (const p of perms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: role.id, permissionId: p.id } },
      update: {},
      create: { organizationId: internalOrgId, roleId: role.id, permissionId: p.id },
    })
  }

  return role
}

async function main() {
  // Ensure the internal org exists; create it if not.
  let internalOrg = await prisma.organization.findFirst({ where: { isInternal: true } })
  if (!internalOrg) {
    internalOrg = await prisma.organization.create({
      data: {
        name: 'Bizotic Internal',
        slug: 'bizotic-internal',
        isInternal: true,
        onboardedAt: new Date(),
      },
    })
    console.log(`Created internal org: ${internalOrg.id}`)
  } else {
    console.log(`Internal org found: ${internalOrg.id}`)
  }

  const role = await ensurePlatformRoleSeeded(internalOrg.id)
  console.log(`platform_owner role ready: ${role.id} (permissions linked: ${PLATFORM_PERMS.join(', ')})`)

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    const needsUpdate = existing.role !== 'platform_owner'
      || existing.organizationId !== internalOrg.id
      || existing.roleRefId !== role.id
      || !existing.isActive
    if (!needsUpdate) {
      console.log(`User ${email} already wired up — no-op.`)
    } else {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: 'platform_owner', organizationId: internalOrg.id, roleRefId: role.id, isActive: true },
      })
      console.log(`Updated ${email} → role: platform_owner, org: ${internalOrg.id}, roleRef: ${role.id}`)
    }
    return
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: passwordHash,
      role: 'platform_owner',
      organizationId: internalOrg.id,
      roleRefId: role.id,
      orgRole: 'OWNER',
      isActive: true,
    },
  })
  console.log(`Created platform_owner: ${user.id}  email=${user.email}`)
}

main()
  .then(() => prisma.$disconnect())
  .then(() => process.exit(0))
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1) })
