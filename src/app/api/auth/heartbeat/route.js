import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function POST() {
  try {
    const user = await getAuthUser()
    if (!user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true, lastSeen: new Date() },
    })

    // Mark users as offline if they haven't sent a heartbeat in 3 minutes
    const threshold = new Date(Date.now() - 3 * 60 * 1000)
    await prisma.user.updateMany({
      where: {
        isOnline: true,
        lastSeen: { lt: threshold },
      },
      data: { isOnline: false },
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
