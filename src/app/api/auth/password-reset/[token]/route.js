import { NextResponse } from 'next/server'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'
import { sendPasswordChangedEmail } from '@/lib/email'
import { getClientIp } from '@/lib/location-gate'

// GET — lightweight validity check used by the reset page so we can show a
// "link expired" state without forcing the user to submit a new password
// first. Returns { valid: boolean } only — never reveals the user identity.
export async function GET(_req, { params }) {
  const { token } = await params
  const tokenHash = crypto.createHash('sha256').update(String(token || '')).digest('hex')
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { id: true, expiresAt: true, consumedAt: true },
  })
  const valid = !!record && !record.consumedAt && record.expiresAt > new Date()
  return NextResponse.json({ valid })
}

// POST — body: { password }. Verifies the token, updates the password,
// consumes the token, invalidates any sibling reset tokens, and sends a
// "Password changed" notification email.
export async function POST(req, { params }) {
  try {
    const { token } = await params
    const body = await req.json().catch(() => ({}))
    const password = typeof body.password === 'string' ? body.password : ''

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    const tokenHash = crypto.createHash('sha256').update(String(token || '')).digest('hex')

    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, consumedAt: true },
    })

    if (!record || record.consumedAt || record.expiresAt < new Date()) {
      return NextResponse.json({ error: 'This reset link is invalid or has expired.' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: record.userId },
      select: { id: true, email: true, name: true, isActive: true, isDeleted: true },
    })
    if (!user || user.isDeleted || !user.isActive) {
      return NextResponse.json({ error: 'This account is no longer active.' }, { status: 400 })
    }

    const hashed = await bcrypt.hash(password, 12)

    await prisma.$transaction([
      // Sprint 3: bump tokenVersion atomically with the password change so
      // every other device this account is signed into is forced to log out.
      prisma.user.update({
        where: { id: user.id },
        data: { password: hashed, tokenVersion: { increment: 1 } },
      }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { consumedAt: new Date() } }),
      // Burn any other live reset tokens for this user so a second link
      // sent earlier can't still be used after a successful reset.
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, id: { not: record.id }, consumedAt: null },
        data: { consumedAt: new Date() },
      }),
    ])

    try {
      await sendPasswordChangedEmail({
        to: user.email,
        name: user.name,
        ipAddress: getClientIp(req),
      })
    } catch (e) {
      console.error('password-changed email failed:', e)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('password-reset/[token] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
