import { NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import prisma from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { signToken } from '@/lib/jwt'
import { getTrialClaims } from '@/lib/plans'
import { isAdmin } from '@/lib/roles'
import { createNotification } from '@/lib/notifications'
import { checkLocationGate, getClientIp } from '@/lib/location-gate'
import { checkLoginRateLimit } from '@/lib/rateLimit'

// Short-lived (5min) JWT the client returns to /api/auth/mfa/verify-login
// alongside the 6-digit code. Carries `purpose: 'mfa'` so it can never be
// confused with a real session token by getAuthUser.
function signMfaChallenge(userId) {
  return jwt.sign({ id: userId, purpose: 'mfa' }, process.env.JWT_SECRET, { expiresIn: '5m' })
}

// Best-effort audit write — never blocks login on a logging error.
async function logAttempt(data) {
  try {
    await prisma.loginAttempt.create({ data })
  } catch (e) {
    console.error('loginAttempt insert failed:', e)
  }
}

export async function POST(req) {
  try {
    const body = await req.json()
    const rawEmail = typeof body.email === 'string' ? body.email : ''
    const email = rawEmail.trim().toLowerCase()
    const password = typeof body.password === 'string' ? body.password : ''
    const lat = typeof body.lat === 'number' ? body.lat : null
    const lng = typeof body.lng === 'number' ? body.lng : null
    // rememberMe defaults to true so existing clients that don't send the
    // flag keep their familiar long session. The form sends it explicitly.
    const rememberMe = body.rememberMe !== false
    const ip = getClientIp(req)

    // Rate-limit BEFORE the DB lookup so a hammering attacker doesn't even
    // get a password-hash comparison done on their behalf.
    const limit = await checkLoginRateLimit({ email, ip })
    if (limit.blocked) {
      await logAttempt({
        email: email || '',
        ipAddress: ip,
        lat,
        lng,
        result: 'RATE_LIMITED',
        reason: `${limit.attempts} failed attempts in 15 min`,
      })
      return NextResponse.json(
        { error: 'Too many failed attempts. Try again in 15 minutes.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
    }

    // Look up case-insensitively so mixed-case emails stored before
    // normalisation was added still log in. New users are written lowercased
    // (see /api/users), so this branch only matters for legacy rows.
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    })

    if (!user || user.isDeleted) {
      await logAttempt({ email: email || '', ipAddress: ip, lat, lng, result: 'BAD_PASSWORD', reason: 'Unknown email' })
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    if (!user.isActive) {
      await logAttempt({ userId: user.id, email, ipAddress: ip, lat, lng, result: 'INACTIVE', reason: 'Account deactivated' })
      return NextResponse.json(
        { error: 'Account is deactivated' },
        { status: 403 }
      )
    }

    if (!user.emailVerified) {
      await logAttempt({ userId: user.id, email, ipAddress: ip, lat, lng, result: 'UNVERIFIED', reason: 'Email not verified' })
      return NextResponse.json(
        {
          error: 'Please verify your email first. We sent you a verification link when you signed up.',
          code: 'EMAIL_UNVERIFIED',
        },
        { status: 403 }
      )
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      try {
        const ua = req.headers.get('user-agent') || 'unknown'
        await prisma.loginHistory.create({ data: { userId: user.id, ipAddress: ip || 'unknown', device: ua, status: 'Failed' } })
      } catch {}
      await logAttempt({ userId: user.id, email, ipAddress: ip, lat, lng, result: 'BAD_PASSWORD', reason: 'Wrong password' })
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    // Location gate — admins exempt per product spec.
    if (!isAdmin(user)) {
      const gate = await checkLocationGate({ userId: user.id, ip, lat, lng })
      if (!gate.allowed) {
        await logAttempt({ userId: user.id, email, ipAddress: ip, lat, lng, result: 'DENIED_LOCATION', reason: gate.reason })
        return NextResponse.json({ error: gate.reason }, { status: 403 })
      }
    }

    // Sprint 3 PR 3: if the user has 2FA enabled, don't issue a session yet.
    // Return a 5-minute MFA challenge token and let the client redeem it at
    // /api/auth/mfa/verify-login. The challenge can't be promoted to a
    // session by getAuthUser because it carries purpose: 'mfa'.
    if (user.mfaEnabled) {
      await logAttempt({ userId: user.id, email, ipAddress: ip, lat, lng, result: 'ALLOWED', reason: 'awaiting MFA' })
      return NextResponse.json({
        requiresMfa: true,
        mfaChallenge: signMfaChallenge(user.id),
      })
    }

    // Mark user as online and record time log
    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true, lastSeen: new Date() },
    })

    await prisma.timeLog.create({
      data: { userId: user.id, action: 'login', timestamp: new Date() },
    })

    try {
      const ua = req.headers.get('user-agent') || 'unknown'
      await prisma.loginHistory.create({ data: { userId: user.id, ipAddress: ip || 'unknown', device: ua, status: 'Success' } })
    } catch {}

    await logAttempt({ userId: user.id, email, ipAddress: ip, lat, lng, result: 'ALLOWED' })

    // Create attendance record for today if not exists & send check-in notification
    try {
      const todayIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
      todayIST.setHours(0, 0, 0, 0)
      const existing = await prisma.attendance.findUnique({
        where: { userId_date: { userId: user.id, date: todayIST } },
      })
      if (!existing) {
        await prisma.attendance.create({
          data: { userId: user.id, date: todayIST, status: 'ABSENT' },
        })
      }
      if (!existing?.checkIn) {
        createNotification({
          userId: user.id,
          type: 'ATTENDANCE_CHECKIN',
          title: 'Mark Your Attendance',
          message: 'You have logged in. Please check in to mark your attendance for today.',
          link: null,
        })
      }
    } catch { /* ignore attendance errors */ }

    const trialClaims = await getTrialClaims(user.organizationId)
    const token = signToken(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
        orgRole: user.orgRole,
        // Sprint 3: bake tokenVersion into the JWT so logout / password reset
        // can invalidate this session by bumping the row.
        tv: user.tokenVersion,
        ...trialClaims,
      },
      { rememberMe }
    )

    // New org owners must finish onboarding before using the app.
    let onboardingRequired = false
    if (user.organizationId) {
      const org = await prisma.organization.findUnique({
        where: { id: user.organizationId },
        select: { onboardedAt: true },
      })
      onboardingRequired = !org?.onboardedAt
    }

    const response = NextResponse.json({
      success: true,
      onboardingRequired,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
        orgRole: user.orgRole
      }
    })

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      // Match JWT expiry: 30 days with Remember Me, 1 day otherwise.
      maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
    })

    return response
  } catch (err) {
    console.error('Login error:', err)
    return NextResponse.json(
      { error: 'Server error', details: err?.message || String(err) },
      { status: 500 }
    )
  }
}
