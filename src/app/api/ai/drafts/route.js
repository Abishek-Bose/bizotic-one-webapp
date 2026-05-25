import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// POST /api/ai/drafts  { feature, content, entityType?, entityId? }
// Persist an AI draft the user has explicitly accepted. This is the ONLY way AI
// content is stored, and it never touches a compliance record — it lives in its
// own AiDraft table, marked accepted, for reference/export.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { feature, content, entityType, entityId } = await req.json().catch(() => ({}))
    if (!feature || !content) {
      return NextResponse.json({ error: 'feature and content are required' }, { status: 400 })
    }

    const db = forOrg(user.organizationId)
    const draft = await db.aiDraft.create({
      data: {
        userId: user.id,
        feature,
        entityType: entityType || null,
        entityId: entityId || null,
        content,
        acceptedAt: new Date(),
      },
    })
    return NextResponse.json({ draft }, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
