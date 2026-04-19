import prisma from './prisma'

/**
 * Catalog of all permissions in the system, grouped by module.
 * Each permission has a stable `key` used in code: `module.action`.
 * Defaults map shows which roles get the permission on first seed.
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

  // Roles & Permissions
  { key: 'roles.view',          label: 'View Roles',               module: 'Roles',       defaults: ['admin'] },
  { key: 'roles.manage',        label: 'Manage Roles & Permissions', module: 'Roles',     defaults: ['admin'] },

  // Settings
  { key: 'settings.view',       label: 'View Settings',            module: 'Settings',    defaults: ['admin'] },
  { key: 'settings.edit',       label: 'Edit Settings',            module: 'Settings',    defaults: ['admin'] },
]

export const SYSTEM_ROLES = [
  { key: 'admin',       label: 'Admin',       description: 'Full system access' },
  { key: 'bdm',         label: 'BDM',         description: 'Business Development Manager' },
  { key: 'team_leader', label: 'Team Leader', description: 'Leads a team and reviews their work' },
  { key: 'team_member', label: 'Team Member', description: 'Standard employee' },
]

/**
 * Check if a user has a given permission key.
 * Resolves via roleRefId → RolePermission → Permission.
 * Falls back to true for the legacy 'admin' role if RBAC not yet seeded.
 */
export async function userHasPermission(user, permissionKey) {
  if (!user) return false
  // Backwards-compat: admin role is always authorized
  if (user.role === 'admin') return true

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

  // Link existing users to roles by string match
  for (const r of allRoles) {
    await prisma.user.updateMany({
      where: { role: r.key, roleRefId: null },
      data: { roleRefId: r.id },
    })
  }
}
