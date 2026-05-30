import { NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import prisma from '@/lib/prisma'
import { signToken } from '@/lib/jwt'
import { getTrialClaims } from '@/lib/plans'
import { decryptSecret, verifyTotp, findRecoveryMatch } from '@/lib/mfa'
import { checkMfaRateLimit } from '@/lib/rateLimit'
import { getClientIp } from '@/lib/location-gate'

const SECRET = process.env.JWT_SECRET

// Best-effort audit row write. Mirrors logAttempt in /api/auth/login.
async function logMfaFailed({ userId, email, ip, reason }) {
  try {
    await prisma.loginAttempt.create({
      data: { userId, email: email || '', ipAddress: ip, result: 'MFA_FAILED', reason },
    })
  } catch (e) {
    console.error('loginAttempt insert failed:', e)
  }
}

// POST /api/auth/mfa/verify-login — body: { mfaChallenge, code, rememberMe? }.
// Second-factor step for users with mfaEnabled. The login route issued the
// mfaChallenge (a 5-minute JWT with purpose: 'mfa'). The user supplies their
// 6-digit TOTP code OR a recovery code. On success we issue the real session
// cookie — identical shape to what /api/auth/login would have done.
export async function POST(req) {
  let body
  try { body = await req.json() } catch { body = {} }

  const challengeToken = typeof body.mfaChallenge === 'string' ? body.mfaChallenge : ''
  const code = typeof body.code === 'string' ? body.code : ''
  const rememberMe = body.rememberMe !== false
  const ip = getClientIp(req)

  // Verify the mfaChallenge JWT first. If it's expired or forged, reject
  // without touching the DB.
  let claims
  try {
    claims = jwt.verify(challengeToken, SECRET)
  } catch {
    return NextResponse.json({ error: 'MFA challenge expired. Sign in again.' }, { status: 401 })
  }
  if (claims?.purpose !== 'mfa' || !claims.id) {
    return NextResponse.json({ error: 'Invalid MFA challenge.' }, { status: 401 })
  }

  // Sprint 5 hardening: brute-force gate. 5 MFA_FAILED rows for this user
  // in the last 15min → 429. Stops an attacker who already has the password
  // from blasting all 1M six-digit codes inside the 5-minute mfaChallenge
  // TTL. Runs BEFORE the DB lookup so a sustained attack doesn't even
  // load the user row.
  const limit = await checkMfaRateLimit({ userId: claims.id })
  if (limit.blocked) {
    return NextResponse.json(
      { error: 'Too many incorrect codes. Try again in 15 minutes.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.id },
    include: { mfaSecret: true },
  })
  if (!user || !user.isActive || user.isDeleted || !user.mfaEnabled || !user.mfaSecret) {
    return NextResponse.json({ error: 'MFA is not enabled on this account.' }, { status: 401 })
  }

  // Try TOTP first (the fast path). If the user has supplied a recovery
  // code instead (12 alphanumeric chars optionally dashed), match that.
  let accepted = false
  let attemptKind = 'totp'
  if (/^\d{6}$/.test(code)) {
    const secretPlain = decryptSecret(user.mfaSecret.secretEncrypted)
    accepted = await verifyTotp({ secretPlain, code })
  } else if (code.length >= 12) {
    attemptKind = 'recovery'
    const matchIdx = await findRecoveryMatch(code, user.mfaSecret.recoveryCodes)
    if (matchIdx >= 0) {
      const remaining = user.mfaSecret.recoveryCodes.filter((_, i) => i !== matchIdx)
      await prisma.userMfaSecret.update({
        where: { userId: user.id },
        data: { recoveryCodes: remaining },
      })
      accepted = true
    }
  } else {
    attemptKind = 'malformed'
  }

  if (!accepted) {
    // Log the failure so the rate limiter can count it on the next attempt.
    await logMfaFailed({ userId: user.id, email: user.email, ip, reason: `Wrong ${attemptKind} code` })
    return NextResponse.json({ error: 'Code is incorrect or expired.' }, { status: 401 })
  }

  // Issue the real session — same shape as /api/auth/login's success branch.
  const trialClaims = await getTrialClaims(user.organizationId)
  const token = signToken(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      orgRole: user.orgRole,
      tv: user.tokenVersion,
      ...trialClaims,
    },
    { rememberMe }
  )

  const response = NextResponse.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      orgRole: user.orgRole,
    },
  })
  response.cookies.set('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
  })
  return response
}
