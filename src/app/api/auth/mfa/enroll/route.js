import { NextResponse } from 'next/server'
import QRCode from 'qrcode'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import {
  newTotpSecret,
  encryptSecret,
  buildOtpauthUri,
  generateRecoveryCodes,
} from '@/lib/mfa'

// POST /api/auth/mfa/enroll — start TOTP enrollment for the signed-in user.
// Returns the otpauth:// URI (rendered as a QR code data URL the client
// can drop into an <img>) and 10 single-use recovery codes the user MUST
// save now — they're hashed at rest and we can't show them again.
//
// Idempotent within the unverified window: re-calling before /verify-enroll
// replaces the secret + recovery codes (the user might have lost the QR
// before scanning it). Once /verify-enroll completes, re-calling errors out
// — the user must /disable first.
export async function POST() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, mfaEnabled: true },
  })
  if (!dbUser) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (dbUser.mfaEnabled) {
    return NextResponse.json(
      { error: '2FA is already enabled. Disable it first if you want to re-enroll.' },
      { status: 409 }
    )
  }

  const secret = newTotpSecret()
  const { plain, hashed } = await generateRecoveryCodes()
  const encrypted = encryptSecret(secret)

  await prisma.userMfaSecret.upsert({
    where: { userId: dbUser.id },
    create: {
      userId: dbUser.id,
      secretEncrypted: encrypted,
      recoveryCodes: hashed,
    },
    update: {
      secretEncrypted: encrypted,
      recoveryCodes: hashed,
      verifiedAt: null,
    },
  })

  const uri = buildOtpauthUri({ secret, account: dbUser.email })
  const qrDataUrl = await QRCode.toDataURL(uri, { errorCorrectionLevel: 'M', margin: 1, width: 220 })

  return NextResponse.json({
    qrDataUrl,
    otpauthUri: uri,
    secret, // shown alongside the QR so users with no scanner can type it
    recoveryCodes: plain,
  })
}
