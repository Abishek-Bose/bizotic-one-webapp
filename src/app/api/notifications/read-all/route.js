import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// PUT /api/notifications/read-all — Mark all notifications as read
export async function PUT() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    await db.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true },
    })

    return NextResponse.json({ message: 'All notifications marked as read' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
