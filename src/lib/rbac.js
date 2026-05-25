import prisma from './prisma'
import {
  PERMISSION_CATALOG,
  ADMIN_ONLY_PERMISSIONS,
  SYSTEM_ROLES,
} from './permissions'

// Re-export the client-safe constants so existing server-side imports keep
// working. Source of truth lives in src/lib/permissions.js.
export { PERMISSION_CATALOG, ADMIN_ONLY_PERMISSIONS, SYSTEM_ROLES }

/**
 * Check if a user has a given permission key.
 * - 'admin' role is always authorized.
 * - 'sub-admin' is authorized for everything EXCEPT admin-only permissions.
 * - Other roles resolve via roleRefId → RolePermission, then per-user
 *   overrides (grant=true / grant=false) layer on top to add or revoke
 *   specific permissions for that user.
 */
export async function userHasPermission(user, permissionKey) {
  if (!user) return false
  if (user.role === 'admin') return true
  if (user.role === 'sub-admin') {
    return !ADMIN_ONLY_PERMISSIONS.has(permissionKey)
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      roleRefId: true,
      roleRef: {
        select: {
          permissions: {
            select: { permission: { select: { key: true } } },
          },
        },
      },
      permissionOverrides: {
        select: { grant: true, permission: { select: { key: true } } },
      },
    },
  })

  if (!dbUser) return false

  const override = dbUser.permissionOverrides?.find(o => o.permission.key === permissionKey)
  if (override) return override.grant

  if (!dbUser.roleRef) return false
  return dbUser.roleRef.permissions.some(p => p.permission.key === permissionKey)
}

/**
 * Resolve the full set of permission keys a user holds, as a string[]. Cheap
 * bulk version of userHasPermission — used to inject `permissions` into the
 * /api/auth/me response so the client can hide UI without per-permission
 * round trips. Server still re-checks every protected route.
 */
export async function getUserPermissions(user) {
  if (!user) return []
  if (user.role === 'admin') {
    return PERMISSION_CATALOG.map(p => p.key)
  }
  if (user.role === 'sub-admin') {
    return PERMISSION_CATALOG.filter(p => !p.adminOnly).map(p => p.key)
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      roleRef: {
        select: {
          permissions: { select: { permission: { select: { key: true } } } },
        },
      },
      permissionOverrides: {
        select: { grant: true, permission: { select: { key: true } } },
      },
    },
  })
  if (!dbUser) return []
  // Start from the role's defaults, then apply per-user overrides on top.
  const effective = new Set(
    (dbUser.roleRef?.permissions || []).map(p => p.permission.key),
  )
  for (const o of (dbUser.permissionOverrides || [])) {
    if (o.grant) effective.add(o.permission.key)
    else effective.delete(o.permission.key)
  }
  return Array.from(effective)
}

/**
 * Idempotent seed: ensures all catalog permissions exist (global) + system
 * roles exist for the organization + default role→permission mappings. Safe to
 * run multiple times. Also links the org's users to their matching Role by key.
 *
 * @param {string} organizationId — the org to seed roles/mappings for. Required.
 */
export async function seedRbac(organizationId) {
  if (!organizationId) {
    throw new Error('seedRbac() requires an organizationId')
  }

  // Permissions — GLOBAL catalog, shared across all orgs.
  for (const p of PERMISSION_CATALOG) {
    await prisma.permission.upsert({
      where: { key: p.key },
      update: { label: p.label, module: p.module },
      create: { key: p.key, label: p.label, module: p.module },
    })
  }

  // Roles — per organization.
  for (const r of SYSTEM_ROLES) {
    await prisma.role.upsert({
      where: { organizationId_key: { organizationId, key: r.key } },
      update: { label: r.label, description: r.description, isSystem: true },
      create: { organizationId, key: r.key, label: r.label, description: r.description, isSystem: true },
    })
  }

  // Default RolePermission mappings (scoped to this org's roles).
  const allPerms = await prisma.permission.findMany()
  const allRoles = await prisma.role.findMany({ where: { organizationId } })
  const roleByKey = Object.fromEntries(allRoles.map(r => [r.key, r]))
  const permByKey = Object.fromEntries(allPerms.map(p => [p.key, p]))

  for (const p of PERMISSION_CATALOG) {
    for (const roleKey of p.defaults) {
      const role = roleByKey[roleKey]
      const perm = permByKey[p.key]
      if (!role || !perm) continue
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
        update: {},
        create: { organizationId, roleId: role.id, permissionId: perm.id },
      })
    }
  }

  // Sub-admin mirrors admin — grant every admin permission EXCEPT adminOnly ones.
  const adminRole = roleByKey['admin']
  const subAdminRole = roleByKey['sub-admin']
  if (adminRole && subAdminRole) {
    const adminPerms = await prisma.rolePermission.findMany({
      where: { roleId: adminRole.id },
      select: { permission: { select: { id: true, key: true } } },
    })
    for (const rp of adminPerms) {
      if (ADMIN_ONLY_PERMISSIONS.has(rp.permission.key)) continue
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: subAdminRole.id, permissionId: rp.permission.id } },
        update: {},
        create: { organizationId, roleId: subAdminRole.id, permissionId: rp.permission.id },
      })
    }
    // Clean up: if an adminOnly permission was previously granted to sub-admin, revoke it.
    const adminOnlyPermIds = Object.values(permByKey)
      .filter(p => ADMIN_ONLY_PERMISSIONS.has(p.key))
      .map(p => p.id)
    if (adminOnlyPermIds.length > 0) {
      await prisma.rolePermission.deleteMany({
        where: { roleId: subAdminRole.id, permissionId: { in: adminOnlyPermIds } },
      })
    }
  }

  // Link this org's users to roles by string match.
  for (const r of allRoles) {
    await prisma.user.updateMany({
      where: { organizationId, role: r.key, roleRefId: null },
      data: { roleRefId: r.id },
    })
  }
}
