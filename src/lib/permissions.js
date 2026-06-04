/**
 * Client-safe permission constants. Mirrors `PERMISSION_CATALOG` in
 * src/lib/rbac.js but contains zero database imports so it's importable
 * from `'use client'` components without dragging Prisma into the browser
 * bundle.
 *
 * Source-of-truth lives here; rbac.js re-exports these to keep server logic
 * unchanged.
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
  { key: 'clients.create',      label: 'Create Clients',           module: 'Clients',     defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'clients.edit',        label: 'Edit Clients',             module: 'Clients',     defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'clients.delete',      label: 'Delete Clients',           module: 'Clients',     defaults: ['admin'] },

  // Tasks
  { key: 'tasks.view',          label: 'View Tasks',               module: 'Tasks',       defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'tasks.create',        label: 'Create Tasks',             module: 'Tasks',       defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'tasks.edit',          label: 'Edit Tasks',               module: 'Tasks',       defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'tasks.assign',        label: 'Assign Tasks',             module: 'Tasks',       defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'tasks.delete',        label: 'Delete Tasks',             module: 'Tasks',       defaults: ['admin'] },

  // Billing
  { key: 'billing.view',        label: 'View Billing',             module: 'Billing',     defaults: ['bdm', 'admin'] },
  { key: 'billing.create',      label: 'Create Invoices',          module: 'Billing',     defaults: ['bdm', 'admin'] },
  { key: 'billing.edit',        label: 'Edit Invoices',            module: 'Billing',     defaults: ['admin'] },
  { key: 'billing.delete',      label: 'Delete Invoices',          module: 'Billing',     defaults: ['admin'] },

  // Net Price Quotes
  { key: 'netPriceQuotes.view',   label: 'View Net Price Quotes',   module: 'Billing',   defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'netPriceQuotes.create', label: 'Create Net Price Quotes', module: 'Billing',   defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'netPriceQuotes.edit',   label: 'Edit Net Price Quotes',   module: 'Billing',   defaults: ['bdm', 'admin'] },
  { key: 'netPriceQuotes.delete', label: 'Delete Net Price Quotes', module: 'Billing',   defaults: ['bdm', 'admin'] },

  // DSC (Digital Signature Certificates)
  { key: 'dsc.view',   label: 'View DSC Entries',   module: 'Tasks', defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'dsc.create', label: 'Create DSC Entries', module: 'Tasks', defaults: ['team_member', 'team_leader', 'bdm', 'admin'] },
  { key: 'dsc.edit',   label: 'Edit DSC Entries',   module: 'Tasks', defaults: ['bdm', 'admin'] },
  { key: 'dsc.delete', label: 'Delete DSC Entries', module: 'Tasks', defaults: ['bdm', 'admin'] },

  // Roles & Permissions — primary admin only
  { key: 'roles.view',          label: 'View Roles',               module: 'Roles',       defaults: ['admin'], adminOnly: true },
  { key: 'roles.manage',        label: 'Manage Roles & Permissions', module: 'Roles',     defaults: ['admin'], adminOnly: true },

  // Settings
  { key: 'settings.view',       label: 'View Settings',            module: 'Settings',    defaults: ['admin'] },
  { key: 'settings.edit',       label: 'Edit Settings',            module: 'Settings',    defaults: ['admin'] },

  // Analytics — Phase 8 practice-ops dashboard. Distinct from reports.* so the
  // partner-facing operations view can widen beyond admin without overloading
  // the Reports module's semantics.
  { key: 'analytics.view_team', label: 'View Team Analytics',      module: 'Analytics',   defaults: ['admin', 'sub-admin', 'bdm', 'team_leader'] },
  { key: 'analytics.view_all',  label: 'View All Analytics',       module: 'Analytics',   defaults: ['admin', 'sub-admin', 'bdm'] },

  // Platform operator — Phase 11. adminOnly so per-org admins can never grant
  // them through the user-permissions UI. Defaults restricted to the new
  // platform_owner role; seeded by the standalone platform-owner seed script.
  { key: 'platform.view',       label: 'Platform: view all customers', module: 'Platform', defaults: ['platform_owner'], adminOnly: true },
  { key: 'platform.act',        label: 'Platform: operate on customers', module: 'Platform', defaults: ['platform_owner'], adminOnly: true },
  { key: 'platform.view_as',    label: 'Platform: view-as a customer user', module: 'Platform', defaults: ['platform_owner'], adminOnly: true },
]

export const ADMIN_ONLY_PERMISSIONS = new Set(
  PERMISSION_CATALOG.filter(p => p.adminOnly).map(p => p.key)
)

export const SYSTEM_ROLES = [
  { key: 'admin',       label: 'Admin',       description: 'Full system access' },
  { key: 'sub-admin',   label: 'Sub-Admin',   description: 'Acts on behalf of admin when admin is unavailable' },
  { key: 'bdm',         label: 'BDM',         description: 'Business Development Manager' },
  { key: 'team_leader', label: 'Team Leader', description: 'Leads a team and reviews their work' },
  { key: 'team_member', label: 'Team Member', description: 'Standard employee' },
  { key: 'platform_owner', label: 'Platform Owner', description: 'Bizotic platform operator — cross-tenant access to all customer firms' },
]

/**
 * Synchronous client-side check. Mirrors `userHasPermission()` (server) but
 * uses the `permissions` array baked into the user object by /api/auth/me.
 * Server-side routes are still the security boundary — this function only
 * decides what to render.
 */
export function userCanClient(user, permissionKey) {
  if (!user) return false
  if (user.role === 'admin') return true
  if (user.role === 'sub-admin') return !ADMIN_ONLY_PERMISSIONS.has(permissionKey)
  return Array.isArray(user.permissions) && user.permissions.includes(permissionKey)
}
