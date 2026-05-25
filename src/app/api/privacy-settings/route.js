import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// Items that admin must NEVER be able to hide — otherwise they could lock
// themselves out of the menu used to unhide things, or out of the dashboard.
const PROTECTED_KEYS = new Set([
  'SYSTEM',
  'SYSTEM::Privacy Settings',
  'SYSTEM::Roles & Permissions',
  'MAIN MENU',
  'MAIN MENU::Dashboard',
])

// GET /api/privacy-settings
// Returns the current set of hidden sidebar keys. Any authenticated user
// reads this — the sidebar uses it to filter its own menu.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const rows = await db.hiddenNavSection.findMany({ select: { key: true } })
    return NextResponse.json({ hiddenKeys: rows.map(r => r.key) })
  } catch (err) {
    console.error('GET /api/privacy-settings error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}

// POST /api/privacy-settings
// Body: { hiddenKeys: string[] } — replaces the entire set with this list.
// Admin-only. Protected keys are silently dropped from the input so admin
// can't lock themselves out (e.g. by hiding the SYSTEM group that contains
// this very page).
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const body = await req.json().catch(() => ({}))
    const incoming = Array.isArray(body?.hiddenKeys) ? body.hiddenKeys : null
    if (!incoming) {
      return NextResponse.json({ error: 'hiddenKeys[] is required' }, { status: 400 })
    }

    const safe = Array.from(new Set(
      incoming
        .filter(k => typeof k === 'string' && k.trim())
        .map(k => k.trim())
        .filter(k => !PROTECTED_KEYS.has(k)),
    ))

    // Replace-all: simplest atomic update for a small key set.
    await db.$transaction([
      db.hiddenNavSection.deleteMany({}),
      ...(safe.length > 0
        ? [db.hiddenNavSection.createMany({
            data: safe.map(key => ({ key, hiddenBy: user.id })),
          })]
        : []),
    ])

    return NextResponse.json({ hiddenKeys: safe })
  } catch (err) {
    console.error('POST /api/privacy-settings error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
