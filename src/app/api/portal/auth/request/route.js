import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { sendPortalOtp } from '@/lib/email'

const isDev = process.env.NODE_ENV !== 'production'
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex')

// POST /api/portal/auth/request { email } — public. Issues a portal login OTP
// to a known portal user. Always responds 200 (no account enumeration).
export async function POST(req) {
  try {
    const { email: rawEmail } = await req.json()
    const email = String(rawEmail || '').trim().toLowerCase()
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 })

    const portalUser = await prisma.clientPortalUser.findFirst({
      where: { email: { equals: email, mode: 'insensitive' }, isActive: true },
      select: { id: true },
    })

    let devCode
    if (portalUser) {
      const code = String(Math.floor(100000 + Math.random() * 900000))
      devCode = code
      await prisma.clientPortalUser.update({
        where: { id: portalUser.id },
        data: { otpHash: hash(code), otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000) },
      })
      sendPortalOtp({ to: email, code }).catch((e) => console.error('portal otp email failed:', e))
    }

    // Uniform response regardless of whether the email exists.
    return NextResponse.json({ ok: true, ...(isDev && devCode ? { devCode } : {}) })
  } catch (err) {
    console.error('portal auth request error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
