import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { signPortalToken, PORTAL_COOKIE } from '@/lib/portalAuth'

const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex')

// POST /api/portal/auth/verify { email, code } — public. On success, sets the
// portal_token cookie scoped to this client + organization.
export async function POST(req) {
  try {
    const { email: rawEmail, code } = await req.json()
    const email = String(rawEmail || '').trim().toLowerCase()
    if (!email || !code) return NextResponse.json({ error: 'Email and code are required' }, { status: 400 })

    const portalUser = await prisma.clientPortalUser.findFirst({
      where: { email: { equals: email, mode: 'insensitive' }, isActive: true },
    })
    if (!portalUser || !portalUser.otpHash || !portalUser.otpExpiresAt) {
      return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 })
    }
    if (portalUser.otpExpiresAt < new Date() || portalUser.otpHash !== hash(code)) {
      return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 })
    }

    await prisma.clientPortalUser.update({
      where: { id: portalUser.id },
      data: { otpHash: null, otpExpiresAt: null, lastLoginAt: new Date() },
    })

    const token = signPortalToken({
      portalUserId: portalUser.id,
      clientId: portalUser.clientId,
      organizationId: portalUser.organizationId,
      email: portalUser.email,
    })

    const res = NextResponse.json({ success: true })
    res.cookies.set(PORTAL_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return res
  } catch (err) {
    console.error('portal auth verify error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
