import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { sendVerificationEmail } from '@/lib/email'
import { checkVerifyResendRateLimit } from '@/lib/rateLimit'

const appUrl = process.env.APP_URL || 'http://localhost:3000'

// POST /api/auth/verify/resend — body: { email }.
// Sends a fresh verification email. Same anti-enumeration contract as the
// password-reset request: always returns 200 with the same body.
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}))
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: true })
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' }, isActive: true, isDeleted: false },
      select: { id: true, name: true, email: true, emailVerified: true },
    })

    if (!user || user.emailVerified) {
      return NextResponse.json({ success: true })
    }

    const limit = await checkVerifyResendRateLimit({ userId: user.id })
    if (limit.blocked) {
      return NextResponse.json({ success: true })
    }

    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    await prisma.$transaction([
      prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } }),
      prisma.emailVerificationToken.create({ data: { userId: user.id, tokenHash, expiresAt } }),
    ])

    try {
      await sendVerificationEmail({
        to: user.email,
        name: user.name,
        verifyUrl: `${appUrl}/api/auth/verify/${rawToken}`,
      })
    } catch (e) {
      console.error('resend verification email failed:', e)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('verify/resend error:', err)
    return NextResponse.json({ success: true })
  }
}
