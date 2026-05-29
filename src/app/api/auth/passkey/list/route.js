import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/auth/passkey/list — the caller's registered passkeys, newest
// first. Returns the prisma id (not the raw credentialId) so the UI can
// pass it to DELETE.
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const credentials = await prisma.userWebauthnCredential.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      deviceName: true,
      transports: true,
      createdAt: true,
      lastUsedAt: true,
    },
  })
  return NextResponse.json({ credentials })
}
