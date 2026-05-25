import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { uploadToS3, deleteFromS3, getPublicUrl } from '@/lib/s3'

const DEFAULT_NAME = 'Company Chat'

async function getOrCreateSettings(db) {
  let s = await db.chatSettings.findFirst()
  if (!s) s = await db.chatSettings.create({ data: { name: DEFAULT_NAME } })
  return s
}

// GET /api/chat/settings — any authenticated user
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)
    const settings = await getOrCreateSettings(db)
    return NextResponse.json({ settings })
  } catch (err) {
    console.error('GET /api/chat/settings failed:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/chat/settings — admin only. Accepts multipart/form-data with:
//   name (text, optional)
//   logo (file, optional)
//   removeLogo ("1" text, optional)
export async function PUT(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const form = await req.formData()
    const name = form.get('name')
    const logo = form.get('logo')
    const removeLogo = form.get('removeLogo') === '1'

    const current = await getOrCreateSettings(db)
    const data = {}

    if (typeof name === 'string') {
      const trimmed = name.trim()
      if (!trimmed) return NextResponse.json({ error: 'Name cannot be empty' }, { status: 400 })
      if (trimmed.length > 80) return NextResponse.json({ error: 'Name too long (max 80 chars)' }, { status: 400 })
      data.name = trimmed
    }

    if (removeLogo) {
      if (current.logoKey) {
        try { await deleteFromS3(current.logoKey) } catch { /* ignore */ }
      }
      data.logoUrl = null
      data.logoKey = null
    } else if (logo && typeof logo === 'object' && logo.size > 0) {
      if (!logo.type?.startsWith('image/')) {
        return NextResponse.json({ error: 'Logo must be an image' }, { status: 400 })
      }
      if (logo.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: 'Logo too large (max 5MB)' }, { status: 400 })
      }
      const buffer = Buffer.from(await logo.arrayBuffer())
      const sanitized = logo.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const key = `chat/settings/${Date.now()}_${sanitized}`
      await uploadToS3(buffer, key, logo.type)
      // Remove old logo if present
      if (current.logoKey) {
        try { await deleteFromS3(current.logoKey) } catch { /* ignore */ }
      }
      data.logoUrl = getPublicUrl(key)
      data.logoKey = key
    }

    const settings = await db.chatSettings.update({ where: { id: current.id }, data })
    return NextResponse.json({ settings })
  } catch (err) {
    console.error('PUT /api/chat/settings failed:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
