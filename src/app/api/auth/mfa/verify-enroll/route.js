import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { decryptSecret, verifyTotp } from '@/lib/mfa'

// POST /api/auth/mfa/verify-enroll — body: { code }.
// User submits the first 6-digit code from their authenticator. On success
// we flip User.mfaEnabled=true and set UserMfaSecret.verifiedAt. From this
// moment on, /api/auth/login will challenge them for a code on every login.
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { code } = await req.json().catch(() => ({}))
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'Enter the 6-digit code from your authenticator' }, { status: 400 })
  }

  const record = await prisma.userMfaSecret.findUnique({ where: { userId: user.id } })
  if (!record) {
    return NextResponse.json({ error: 'No enrollment in progress. Start over.' }, { status: 400 })
  }
  if (record.verifiedAt) {
    return NextResponse.json({ error: '2FA is already verified for this account.' }, { status: 409 })
  }

  const secretPlain = decryptSecret(record.secretEncrypted)
  if (!(await verifyTotp({ secretPlain, code }))) {
    return NextResponse.json({ error: "That code didn't match. Try the next one your app shows." }, { status: 401 })
  }

  await prisma.$transaction([
    prisma.userMfaSecret.update({
      where: { userId: user.id },
      data: { verifiedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { mfaEnabled: true },
    }),
  ])

  return NextResponse.json({ success: true })
}
