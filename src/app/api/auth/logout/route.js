import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function POST() {
  try {
    const user = await getAuthUser()
    if (user?.id) {
      await prisma.user.update({
        where: { id: user.id },
        data: { isOnline: false },
      })

      await prisma.timeLog.create({
        data: { userId: user.id, action: 'logout' },
      })
    }
  } catch {
    // ignore — user might already be invalid
  }

  const response = NextResponse.json({ success: true })
  response.cookies.delete('token')
  return response
}
