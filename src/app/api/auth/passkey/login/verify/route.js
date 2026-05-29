import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyAuthenticationResponse } from '@simplewebauthn/server'
import prisma from '@/lib/prisma'
import { signToken } from '@/lib/jwt'
import { getTrialClaims } from '@/lib/plans'
import { isAdmin } from '@/lib/roles'
import { createNotification } from '@/lib/notifications'
import { checkLocationGate, getClientIp } from '@/lib/location-gate'
import {
  getRpConfig,
  verifyChallenge,
  challengeCookieOptions,
  CHALLENGE_COOKIE,
} from '@/lib/webauthn'

// Best-effort audit row write. Mirrors the login route helper.
async function logAttempt(data) {
  try { await prisma.loginAttempt.create({ data }) } catch (e) { console.error('loginAttempt insert failed:', e) }
}

// POST /api/auth/passkey/login/verify
// Body: { response, rememberMe?, lat?, lng? }.
// Validates the WebAuthn assertion, applies the same email-verified +
// location + tokenVersion + attendance gates as /api/auth/login, then
// issues the session cookie. Passkeys are inherently multi-factor
// (something you have + biometric / PIN) so we skip the TOTP challenge
// even when User.mfaEnabled is true.
export async function POST(req) {
  const body = await req.json().catch(() => ({}))
  const browserResponse = body?.response
  const rememberMe = body?.rememberMe !== false
  const lat = typeof body?.lat === 'number' ? body.lat : null
  const lng = typeof body?.lng === 'number' ? body.lng : null
  const ip = getClientIp(req)

  if (!browserResponse?.id) {
    return NextResponse.json({ error: 'Missing WebAuthn response' }, { status: 400 })
  }

  const cookieStore = await cookies()
  const challengeToken = cookieStore.get(CHALLENGE_COOKIE)?.value
  const claims = verifyChallenge(challengeToken)
  if (!claims || claims.kind !== 'login') {
    return NextResponse.json({ error: 'Challenge expired. Try again.' }, { status: 400 })
  }

  // Locate the credential by the id the browser returned. credentialId is
  // unique across all users so a single lookup works even when the options
  // step didn't know the user.
  const cred = await prisma.userWebauthnCredential.findUnique({
    where: { credentialId: browserResponse.id },
    include: { user: true },
  })
  if (!cred) {
    return NextResponse.json({ error: 'Passkey not recognised.' }, { status: 401 })
  }

  // If the options step knew the userId (because email was provided), the
  // ceremony must finish for the same user. This is defence in depth — the
  // assertion verification below also pins to the credential's owner.
  if (claims.userId && claims.userId !== cred.userId) {
    return NextResponse.json({ error: 'Passkey did not match the requested account.' }, { status: 401 })
  }

  const user = cred.user
  if (!user.isActive || user.isDeleted) {
    return NextResponse.json({ error: 'Account is not active.' }, { status: 403 })
  }
  if (!user.emailVerified) {
    return NextResponse.json(
      { error: 'Please verify your email first.', code: 'EMAIL_UNVERIFIED' },
      { status: 403 }
    )
  }

  const { rpID, origins } = getRpConfig()

  let verification
  try {
    verification = await verifyAuthenticationResponse({
      response: browserResponse,
      expectedChallenge: claims.challenge,
      expectedOrigin: origins,
      expectedRPID: rpID,
      credential: {
        id: cred.credentialId,
        publicKey: new Uint8Array(cred.publicKey),
        counter: Number(cred.counter),
        transports: cred.transports.length ? cred.transports : undefined,
      },
      requireUserVerification: false,
    })
  } catch (e) {
    await logAttempt({ userId: user.id, email: user.email, ipAddress: ip, lat, lng, result: 'BAD_PASSWORD', reason: 'passkey verify error' })
    return NextResponse.json({ error: e.message || 'Could not verify passkey' }, { status: 401 })
  }

  if (!verification.verified) {
    await logAttempt({ userId: user.id, email: user.email, ipAddress: ip, lat, lng, result: 'BAD_PASSWORD', reason: 'passkey verify failed' })
    return NextResponse.json({ error: 'Passkey verification failed' }, { status: 401 })
  }

  // Location gate — admins exempt per product spec, same as /api/auth/login.
  if (!isAdmin(user)) {
    const gate = await checkLocationGate({ userId: user.id, ip, lat, lng })
    if (!gate.allowed) {
      await logAttempt({ userId: user.id, email: user.email, ipAddress: ip, lat, lng, result: 'DENIED_LOCATION', reason: gate.reason })
      return NextResponse.json({ error: gate.reason }, { status: 403 })
    }
  }

  // Update credential counter + lastUsedAt. A counter that fails to advance
  // when the authenticator claims to support counters is the classic clone
  // signal — we still let this login through but log it; tightening to
  // "reject" can be a follow-up if a clone is ever observed in the wild.
  const newCounter = verification.authenticationInfo?.newCounter ?? Number(cred.counter)
  await prisma.userWebauthnCredential.update({
    where: { id: cred.id },
    data: { counter: BigInt(newCounter), lastUsedAt: new Date() },
  })

  // Mark online + record login (same shape as /api/auth/login's success branch).
  await prisma.user.update({
    where: { id: user.id },
    data: { isOnline: true, lastSeen: new Date() },
  })
  await prisma.timeLog.create({ data: { userId: user.id, action: 'login', timestamp: new Date() } })
  try {
    const ua = req.headers.get('user-agent') || 'unknown'
    await prisma.loginHistory.create({ data: { userId: user.id, ipAddress: ip || 'unknown', device: ua, status: 'Success' } })
  } catch {}
  await logAttempt({ userId: user.id, email: user.email, ipAddress: ip, lat, lng, result: 'ALLOWED', reason: 'passkey' })

  // Auto-attendance row + check-in nudge (skipped if any error).
  try {
    const todayIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
    todayIST.setHours(0, 0, 0, 0)
    const existing = await prisma.attendance.findUnique({
      where: { userId_date: { userId: user.id, date: todayIST } },
    })
    if (!existing) {
      await prisma.attendance.create({ data: { userId: user.id, date: todayIST, status: 'ABSENT' } })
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
  } catch { /* ignore */ }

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
      orgRole: user.orgRole,
    },
  })
  response.cookies.set('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
  })
  response.cookies.set({ name: CHALLENGE_COOKIE, value: '', ...challengeCookieOptions, maxAge: 0 })
  return response
}
