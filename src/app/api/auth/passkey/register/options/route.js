import { NextResponse } from 'next/server'
import { generateRegistrationOptions } from '@simplewebauthn/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import {
  getRpConfig,
  signChallenge,
  challengeCookieOptions,
  CHALLENGE_COOKIE,
  userIdToBytes,
} from '@/lib/webauthn'

// POST /api/auth/passkey/register/options
// Returns the PublicKeyCredentialCreationOptions the browser passes to
// navigator.credentials.create(). Also issues a 5-minute passkey_chal
// cookie so the matching /verify call can recall the random challenge.
export async function POST() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, name: true },
  })
  if (!dbUser) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const existing = await prisma.userWebauthnCredential.findMany({
    where: { userId: user.id },
    select: { credentialId: true, transports: true },
  })

  const { rpID, rpName } = getRpConfig()

  const options = await generateRegistrationOptions({
    rpID,
    rpName,
    userID: userIdToBytes(dbUser.id),
    userName: dbUser.email,
    userDisplayName: dbUser.name || dbUser.email,
    attestationType: 'none',
    // Tell the browser to refuse if any of the user's existing credentials
    // would be re-presented — prevents accidental double-registration of
    // the same device.
    excludeCredentials: existing.map((c) => ({
      id: c.credentialId,
      transports: c.transports.length ? c.transports : undefined,
    })),
    authenticatorSelection: {
      // Either a platform authenticator (Touch ID, Windows Hello, Android
      // biometric) OR a roaming key (YubiKey). Don't restrict — let the
      // user pick what they have.
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  })

  const response = NextResponse.json(options)
  response.cookies.set({
    name: CHALLENGE_COOKIE,
    value: signChallenge({ challenge: options.challenge, userId: dbUser.id, kind: 'register' }),
    ...challengeCookieOptions,
  })
  return response
}
