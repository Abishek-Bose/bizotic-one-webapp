import prisma from './prisma'

/**
 * Catalog of all permissions in the system, grouped by module.
 * Each permission has a stable `key` used in code: `module.action`.
 * `defaults` — roles that get this permission on first seed.
 * `adminOnly: true` — blocks sub-admin from inheriting this permission.
 *   Use for sensitive ops only the primary admin should perform
 *   (e.g. role/permission management, deleting other admins).
 */
export const PERMISSION_CATALOG = [
  // Reports
  { key: 'reports.submit',      label: 'Submit Reports',           module: 'Reports',     defaults: ['team_member', 'team_leader', 'bdm'] },
  { key: 'reports.view_own',    label: 'View Own Reports',         module: 'Reports',     defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'reports.view_team',   label: 'View Team Reports',        module: 'Reports',     defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'reports.view_all',    label: 'View All Reports',         module: 'Reports',     defaults: ['bdm', 'admin'] },
  { key: 'reports.review',      label: 'Review / Approve Reports', module: 'Reports',     defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'reports.comment',     label: 'Comment on Reports',       module: 'Reports',     defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },

  // Attendance
  { key: 'attendance.mark',     label: 'Mark Own Attendance',      module: 'Attendance',  defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'attendance.view_own', label: 'View Own Attendance',      module: 'Attendance',  defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'attendance.view_all', label: 'View All Attendance',      module: 'Attendance',  defaults: ['admin'] },
  { key: 'attendance.edit',     label: 'Edit Attendance Records',  module: 'Attendance',  defaults: ['admin'] },

  // Users
  { key: 'users.view',          label: 'View Users',               module: 'Users',       defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'users.create',        label: 'Create Users',             module: 'Users',       defaults: ['admin'] },
  { key: 'users.edit',          label: 'Edit Users',               module: 'Users',       defaults: ['admin'] },
  { key: 'users.delete',        label: 'Delete Users',             module: 'Users',       defaults: ['admin'] },

  // Deals
  { key: 'deals.view',          label: 'View Deals',               module: 'Deals',       defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'deals.create',        label: 'Create Deals',             module: 'Deals',       defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'deals.edit',          label: 'Edit Deals',               module: 'Deals',       defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'deals.delete',        label: 'Delete Deals',             module: 'Deals',       defaults: ['bdm', 'admin'] },

  // Leads
  { key: 'leads.view',          label: 'View Leads',               module: 'Leads',       defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'leads.create',        label: 'Create Leads',             module: 'Leads',       defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'leads.edit',          label: 'Edit Leads',               module: 'Leads',       defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'leads.delete',        label: 'Delete Leads',             module: 'Leads',       defaults: ['bdm', 'admin'] },

  // Clients
  { key: 'clients.view',        label: 'View Clients',             module: 'Clients',     defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'clients.create',      label: 'Create Clients',           module: 'Clients',     defaults: ['bdm', 'admin'] },
  { key: 'clients.edit',        label: 'Edit Clients',             module: 'Clients',     defaults: ['bdm', 'admin'] },
  { key: 'clients.delete',      label: 'Delete Clients',           module: 'Clients',     defaults: ['admin'] },

  // Tasks
  { key: 'tasks.view',          label: 'View Tasks',               module: 'Tasks',       defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'tasks.create',        label: 'Create Tasks',             module: 'Tasks',       defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'tasks.edit',          label: 'Edit Tasks',               module: 'Tasks',       defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'tasks.assign',        label: 'Assign Tasks',             module: 'Tasks',       defaults: ['team_leader', 'bdm', 'admin'] },
  { key: 'tasks.delete',        label: 'Delete Tasks',             module: 'Tasks',       defaults: ['admin'] },

  // Billing
  { key: 'billing.view',        label: 'View Billing',             module: 'Billing',     defaults: ['bdm', 'admin'] },
  { key: 'billing.create',      label: 'Create Invoices',          module: 'Billing',     defaults: ['bdm', 'admin'] },
  { key: 'billing.edit',        label: 'Edit Invoices',            module: 'Billing',     defaults: ['admin'] },
  { key: 'billing.delete',      label: 'Delete Invoices',          module: 'Billing',     defaults: ['admin'] },

  // Roles & Permissions — primary admin only
  { key: 'roles.view',          label: 'View Roles',               module: 'Roles',       defaults: ['admin'], adminOnly: true },
  { key: 'roles.manage',        label: 'Manage Roles & Permissions', module: 'Roles',     defaults: ['admin'], adminOnly: true },

  // Settings
  { key: 'settings.view',       label: 'View Settings',            module: 'Settings',    defaults: ['admin'] },
  { key: 'settings.edit',       label: 'Edit Settings',            module: 'Settings',    defaults: ['admin'] },
]

// Quick-access set of admin-only permission keys.
export const ADMIN_ONLY_PERMISSIONS = new Set(
  PERMISSION_CATALOG.filter(p => p.adminOnly).map(p => p.key)
)

export const SYSTEM_ROLES = [
  { key: 'admin',       label: 'Admin',       description: 'Full system access' },
  { key: 'sub-admin',   label: 'Sub-Admin',   description: 'Acts on behalf of admin when admin is unavailable' },
  { key: 'bdm',         label: 'BDM',         description: 'Business Development Manager' },
  { key: 'team_leader', label: 'Team Leader', description: 'Leads a team and reviews their work' },
  { key: 'team_member', label: 'Team Member', description: 'Standard employee' },
]

/**
 * Check if a user has a given permission key.
 * - 'admin' role is always authorized.
 * - 'sub-admin' is authorized for everything EXCEPT admin-only permissions.
 * - Other roles resolve via roleRefId → RolePermission → Permission.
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
    },
  })

  if (!dbUser?.roleRef) return false
  return dbUser.roleRef.permissions.some(p => p.permission.key === permissionKey)
}

/**
 * Idempotent seed: ensures all catalog permissions exist + system roles exist
 * + default role→permission mappings. Safe to run multiple times.
 * Also links existing users to their matching Role by string key.
 */
export async function seedRbac() {
  // Permissions
  for (const p of PERMISSION_CATALOG) {
    await prisma.permission.upsert({
      where: { key: p.key },
      update: { label: p.label, module: p.module },
      create: { key: p.key, label: p.label, module: p.module },
    })
  }

  // Roles
  for (const r of SYSTEM_ROLES) {
    await prisma.role.upsert({
      where: { key: r.key },
      update: { label: r.label, description: r.description, isSystem: true },
      create: { key: r.key, label: r.label, description: r.description, isSystem: true },
    })
  }

  // Default RolePermission mappings
  const allPerms = await prisma.permission.findMany()
  const allRoles = await prisma.role.findMany()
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
        create: { roleId: role.id, permissionId: perm.id },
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
        create: { roleId: subAdminRole.id, permissionId: rp.permission.id },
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

  // Link existing users to roles by string match
  for (const r of allRoles) {
    await prisma.user.updateMany({
      where: { role: r.key, roleRefId: null },
      data: { roleRefId: r.id },
    })
  }
}
