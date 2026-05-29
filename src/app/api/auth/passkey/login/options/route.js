import { NextResponse } from 'next/server'
import { generateAuthenticationOptions } from '@simplewebauthn/server'
import prisma from '@/lib/prisma'
import {
  getRpConfig,
  signChallenge,
  challengeCookieOptions,
  CHALLENGE_COOKIE,
} from '@/lib/webauthn'

// POST /api/auth/passkey/login/options
// Body: { email }. Returns PublicKeyCredentialRequestOptions for
// navigator.credentials.get(). Anti-enumeration: even for an unknown email
// (or one with no passkeys) we still return well-formed options with an
// empty allowCredentials list; the browser will fail with "no credentials
// available" which is indistinguishable from "user doesn't exist". The
// challenge cookie carries the userId when known so the verify step can
// avoid a credential -> user lookup.
export async function POST(req) {
  const body = await req.json().catch(() => ({}))
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''

  const { rpID } = getRpConfig()

  let userId = null
  let allowCredentials = []

  if (email) {
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' }, isActive: true, isDeleted: false },
      select: {
        id: true,
        webauthnCredentials: { select: { credentialId: true, transports: true } },
      },
    })
    if (user && user.webauthnCredentials.length > 0) {
      userId = user.id
      allowCredentials = user.webauthnCredentials.map((c) => ({
        id: c.credentialId,
        transports: c.transports.length ? c.transports : undefined,
      }))
    }
  }

  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials,
    userVerification: 'preferred',
  })

  const response = NextResponse.json(options)
  response.cookies.set({
    name: CHALLENGE_COOKIE,
    value: signChallenge({ challenge: options.challenge, userId, kind: 'login' }),
    ...challengeCookieOptions,
  })
  return response
}
