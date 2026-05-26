import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// POST /api/auth/mfa/disable — body: { password }.
// Removing 2FA is a security-sensitive action — require the current password
// even though the session is already authenticated. The MFA row is hard-
// deleted; if the user re-enrolls later they get a fresh secret and codes.
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { password } = await req.json().catch(() => ({}))
  if (typeof password !== 'string' || !password) {
    return NextResponse.json({ error: 'Enter your current password to disable 2FA' }, { status: 400 })
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, password: true, mfaEnabled: true },
  })
  if (!dbUser) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (!dbUser.mfaEnabled) {
    return NextResponse.json({ error: '2FA is not enabled on this account' }, { status: 400 })
  }

  const ok = await bcrypt.compare(password, dbUser.password)
  if (!ok) {
    return NextResponse.json({ error: 'Password is incorrect' }, { status: 401 })
  }

  // deleteMany rather than delete + .catch — .catch on a Prisma operation
  // returns a plain Promise that breaks $transaction([...]) typing, causing
  // the whole transaction to abort with a 500 even though the individual
  // operation succeeded.
  await prisma.$transaction([
    prisma.userMfaSecret.deleteMany({ where: { userId: user.id } }),
    prisma.user.update({
      where: { id: user.id },
      data: { mfaEnabled: false },
    }),
  ])

  return NextResponse.json({ success: true })
}
