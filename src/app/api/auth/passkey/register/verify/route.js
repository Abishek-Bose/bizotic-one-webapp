import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyRegistrationResponse } from '@simplewebauthn/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import {
  getRpConfig,
  verifyChallenge,
  challengeCookieOptions,
  CHALLENGE_COOKIE,
} from '@/lib/webauthn'

// POST /api/auth/passkey/register/verify
// Body: { response, deviceName? }. Validates the WebAuthn attestation
// against the challenge stashed in the passkey_chal cookie and persists the
// credential on success.
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const browserResponse = body?.response
  const deviceName = typeof body?.deviceName === 'string' ? body.deviceName.trim().slice(0, 80) : null

  if (!browserResponse) {
    return NextResponse.json({ error: 'Missing WebAuthn response' }, { status: 400 })
  }

  const cookieStore = await cookies()
  const challengeToken = cookieStore.get(CHALLENGE_COOKIE)?.value
  const claims = verifyChallenge(challengeToken)
  if (!claims || claims.kind !== 'register' || claims.userId !== user.id) {
    return NextResponse.json({ error: 'Challenge expired. Start over.' }, { status: 400 })
  }

  const { rpID, origins } = getRpConfig()

  let verification
  try {
    verification = await verifyRegistrationResponse({
      response: browserResponse,
      expectedChallenge: claims.challenge,
      expectedOrigin: origins,
      expectedRPID: rpID,
      requireUserVerification: false,
    })
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Could not verify passkey' }, { status: 400 })
  }

  if (!verification.verified || !verification.registrationInfo) {
    return NextResponse.json({ error: 'Passkey verification failed' }, { status: 400 })
  }

  const { credential } = verification.registrationInfo
  // credential = { id (base64url), publicKey (Uint8Array), counter, transports? }

  // Reject if already registered (shouldn't happen — excludeCredentials
  // covers it — but defend in depth).
  const existing = await prisma.userWebauthnCredential.findUnique({
    where: { credentialId: credential.id },
    select: { id: true, userId: true },
  })
  if (existing) {
    if (existing.userId !== user.id) {
      // Same physical key was registered against a different user. Refuse.
      return NextResponse.json({ error: 'This passkey is already linked to a different account.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'This passkey is already registered.' }, { status: 409 })
  }

  await prisma.userWebauthnCredential.create({
    data: {
      userId: user.id,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey),
      counter: BigInt(credential.counter || 0),
      transports: Array.isArray(browserResponse.response?.transports)
        ? browserResponse.response.transports
        : [],
      deviceName: deviceName || null,
    },
  })

  const response = NextResponse.json({ success: true })
  response.cookies.set({ name: CHALLENGE_COOKIE, value: '', ...challengeCookieOptions, maxAge: 0 })
  return response
}
