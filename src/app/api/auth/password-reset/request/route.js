import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { sendPasswordResetEmail } from '@/lib/email'
import { checkPasswordResetRateLimit } from '@/lib/rateLimit'
import { getClientIp } from '@/lib/location-gate'

const appUrl = process.env.APP_URL || 'http://localhost:3000'

// POST /api/auth/password-reset/request — body: { email }.
// Always returns 200 with the same shape, regardless of whether the email
// matches a user. This prevents account enumeration via the reset flow.
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}))
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: true })
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' }, isActive: true, isDeleted: false },
      select: { id: true, name: true, email: true },
    })

    if (user) {
      const limit = await checkPasswordResetRateLimit({ userId: user.id })
      if (!limit.blocked) {
        const rawToken = crypto.randomBytes(32).toString('hex')
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 60 minutes
        const ipAddress = getClientIp(req)

        await prisma.passwordResetToken.create({
          data: { userId: user.id, tokenHash, expiresAt, ipAddress },
        })

        try {
          await sendPasswordResetEmail({
            to: user.email,
            name: user.name,
            resetUrl: `${appUrl}/reset-password/${rawToken}`,
          })
        } catch (e) {
          console.error('password-reset email failed:', e)
        }
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('password-reset/request error:', err)
    // Even on errors, return the same shape so timing can't be used to probe.
    return NextResponse.json({ success: true })
  }
}
