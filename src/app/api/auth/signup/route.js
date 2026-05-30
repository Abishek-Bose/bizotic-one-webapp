import { NextResponse } from 'next/server'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'
import { seedRbac } from '@/lib/rbac'
import { sendVerificationEmail } from '@/lib/email'

const appUrl = process.env.APP_URL || 'http://localhost:3000'

function slugify(name) {
  const base = String(name || 'firm')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40) || 'firm'
  return `${base}-${crypto.randomBytes(3).toString('hex')}`
}

export async function POST(req) {
  try {
    const body = await req.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const firmName = typeof body.firmName === 'string' ? body.firmName.trim() : ''
    const email = (typeof body.email === 'string' ? body.email : '').trim().toLowerCase()
    const password = typeof body.password === 'string' ? body.password : ''
    // Optional phone in E.164 form (e.g. +919876543210). Front-end concatenates
    // country code + number; if either is missing we accept the field as blank.
    const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : ''
    const acceptTerms = body.acceptTerms === true

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'A valid email is required' }, { status: 400 })
    }
    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }
    if (!firmName) {
      return NextResponse.json({ error: 'Firm name is required' }, { status: 400 })
    }
    if (!acceptTerms) {
      return NextResponse.json({ error: 'You must accept the Terms & Conditions' }, { status: 400 })
    }

    // Phone validation: must look like E.164 (+ followed by 10-15 digits) or
    // be empty. Reject obviously malformed values so a typo doesn't slip into
    // the WhatsApp pipeline.
    if (rawPhone && !/^\+\d{10,15}$/.test(rawPhone)) {
      return NextResponse.json(
        { error: 'Phone must include the country code (e.g. +919876543210)' },
        { status: 400 }
      )
    }
    const phone = rawPhone || null

    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    })
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }

    // Sprint 5 hardening: bcrypt cost 12 across all password-write paths
    // (was 10 on signup, 12 on reset, 10 on profile change). Normalized so
    // a single user's password hashing strength doesn't depend on which
    // surface they last touched.
    const hashed = await bcrypt.hash(password, 12)
    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    // Atomic: organization + owner user + verification token. If any step
    // fails, nothing is persisted (no half-created org).
    const { organization, user } = await prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: { name: firmName, slug: slugify(firmName) },
      })
      const user = await tx.user.create({
        data: {
          organizationId: organization.id,
          name: name || firmName,
          email,
          password: hashed,
          phone,
          role: 'admin',        // reuse admin for in-app permissions
          orgRole: 'org-owner', // billing / ownership marker
          emailVerified: false,
          acceptedTermsAt: new Date(),
        },
      })
      await tx.emailVerificationToken.create({
        data: { userId: user.id, tokenHash, expiresAt },
      })
      return { organization, user }
    })

    // Seed this org's roles/permissions (idempotent, self-healing). Outside the
    // transaction to keep the tx short; failures are recovered on next login.
    try {
      await seedRbac(organization.id)
      const adminRole = await prisma.role.findUnique({
        where: { organizationId_key: { organizationId: organization.id, key: 'admin' } },
        select: { id: true },
      })
      if (adminRole) {
        await prisma.user.update({ where: { id: user.id }, data: { roleRefId: adminRole.id } })
      }
    } catch (e) {
      console.error('seedRbac after signup failed (will self-heal):', e)
    }

    try {
      await sendVerificationEmail({
        to: email,
        name: user.name,
        verifyUrl: `${appUrl}/api/auth/verify/${rawToken}`,
      })
    } catch (e) {
      console.error('verification email failed:', e)
    }

    return NextResponse.json({ success: true, message: 'Account created. Check your email to verify.' })
  } catch (err) {
    console.error('Signup error:', err)
    return NextResponse.json({ error: 'Server error', details: err?.message || String(err) }, { status: 500 })
  }
}
