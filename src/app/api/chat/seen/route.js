import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// POST /api/chat/seen — Mark messages as seen
// Body: { messageIds: string[] }
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { messageIds } = await req.json()

    if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
      return NextResponse.json({ error: 'messageIds required' }, { status: 400 })
    }

    // Batch upsert — skip messages already seen by this user
    const data = messageIds.map(messageId => ({
      messageId,
      userId: user.id,
    }))

    await db.$transaction(
      data.map(d =>
        db.messageSeen.upsert({
          where: { messageId_userId: { messageId: d.messageId, userId: d.userId } },
          update: {},
          create: d,
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
