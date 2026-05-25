import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'

const appUrl = process.env.APP_URL || 'http://localhost:3000'

// GET /api/auth/verify/<rawToken> — confirm an email address from the link in
// the verification email, then redirect to login.
export async function GET(_req, { params }) {
  const { token } = await params
  const tokenHash = crypto.createHash('sha256').update(String(token || '')).digest('hex')

  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, expiresAt: true },
  })

  if (!record || record.expiresAt < new Date()) {
    if (record) {
      await prisma.emailVerificationToken.delete({ where: { id: record.id } }).catch(() => {})
    }
    return NextResponse.redirect(new URL('/login?verify=expired', appUrl))
  }

  await prisma.user.update({
    where: { id: record.userId },
    data: { emailVerified: true },
  })
  // One-time token: consume it (and any siblings for this user).
  await prisma.emailVerificationToken.deleteMany({ where: { userId: record.userId } }).catch(() => {})

  return NextResponse.redirect(new URL('/login?verified=1', appUrl))
}
