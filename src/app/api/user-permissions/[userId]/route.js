import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { ADMIN_ONLY_PERMISSIONS } from '@/lib/permissions'

// GET /api/user-permissions/[userId]
// Returns:
//   - the target user's role + label
//   - every permission in the catalog with:
//       roleHas:  whether the user's role grants it by default
//       override: { grant } or null (per-user override on top of the role)
//       effective: the resolved boolean
// admin/sub-admin shortcuts are flagged but NOT editable since their
// authorization is hard-coded — see userHasPermission().
export async function GET(_req, { params }) {
  try {
    const auth = await getAuthUser()
    if (!auth) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(auth)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(auth.organizationId)

    const { userId } = await params
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, email: true, role: true,
        roleRef: {
          select: {
            id: true, key: true, label: true,
            permissions: { select: { permission: { select: { id: true, key: true } } } },
          },
        },
        permissionOverrides: {
          select: { grant: true, permission: { select: { id: true, key: true } } },
        },
      },
    })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    const allPermissions = await prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { key: 'asc' }],
      select: { id: true, key: true, label: true, module: true },
    })

    const roleKeys = new Set((user.roleRef?.permissions || []).map(rp => rp.permission.key))
    const overrideMap = new Map(
      (user.permissionOverrides || []).map(o => [o.permission.key, o.grant]),
    )

    // Admin / sub-admin shortcuts: their effective permissions don't come from
    // the DB tables. Flag the row as locked so the UI can disable the toggles.
    const hardCoded = user.role === 'admin'
      ? () => true
      : user.role === 'sub-admin'
        ? (key) => !ADMIN_ONLY_PERMISSIONS.has(key)
        : null

    const items = allPermissions.map(p => {
      const roleHas = roleKeys.has(p.key)
      const override = overrideMap.has(p.key) ? { grant: overrideMap.get(p.key) } : null
      const effective = hardCoded ? hardCoded(p.key) : (override ? override.grant : roleHas)
      return {
        id: p.id, key: p.key, label: p.label, module: p.module,
        roleHas, override, effective,
        locked: !!hardCoded,
      }
    })

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      role: user.roleRef ? { id: user.roleRef.id, key: user.roleRef.key, label: user.roleRef.label } : null,
      hardCoded: !!hardCoded,
      permissions: items,
    })
  } catch (err) {
    console.error('GET /api/user-permissions/[userId] error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}

// PUT /api/user-permissions/[userId]
// Body: { effective: { [permissionKey]: boolean } }
// Computes the diff against the user's role defaults and writes per-user
// override rows for the differences. Permission keys not in the body are
// untouched. Any existing override that now matches the role default is
// removed (collapses back to "use role default").
export async function PUT(req, { params }) {
  try {
    const auth = await getAuthUser()
    if (!auth) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(auth)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(auth.organizationId)

    const { userId } = await params
    const body = await req.json().catch(() => ({}))
    const desired = body?.effective
    if (!desired || typeof desired !== 'object') {
      return NextResponse.json({ error: 'effective {key: bool} map is required' }, { status: 400 })
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true, role: true,
        roleRef: {
          select: { permissions: { select: { permission: { select: { id: true, key: true } } } } },
        },
      },
    })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    if (user.role === 'admin' || user.role === 'sub-admin') {
      return NextResponse.json(
        { error: 'admin and sub-admin permissions are hard-coded and cannot be overridden' },
        { status: 400 },
      )
    }

    const allPerms = await prisma.permission.findMany({ select: { id: true, key: true } })
    const permByKey = Object.fromEntries(allPerms.map(p => [p.key, p]))
    const roleKeys = new Set((user.roleRef?.permissions || []).map(rp => rp.permission.key))

    const upserts = []
    const deletes = []
    for (const [key, want] of Object.entries(desired)) {
      const perm = permByKey[key]
      if (!perm) continue // ignore unknown keys
      const wantBool = !!want
      const roleHas = roleKeys.has(key)
      if (wantBool === roleHas) {
        // Effective matches role default — drop any override row.
        deletes.push(db.userPermissionOverride.deleteMany({
          where: { userId, permissionId: perm.id },
        }))
      } else {
        // Effective diverges from role default — write/update an override.
        upserts.push(db.userPermissionOverride.upsert({
          where: { userId_permissionId: { userId, permissionId: perm.id } },
          update: { grant: wantBool },
          create: { userId, permissionId: perm.id, grant: wantBool },
        }))
      }
    }

    await db.$transaction([...deletes, ...upserts])
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PUT /api/user-permissions/[userId] error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
