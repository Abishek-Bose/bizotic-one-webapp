import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { sendWhatsAppOtp } from '@/lib/whatsapp'

const isDev = process.env.NODE_ENV !== 'production'
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex')

// POST /api/demo-request — public. Create a lead + send a WhatsApp OTP.
export async function POST(req) {
  try {
    const body = await req.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const phoneDigits = String(body.phone || '').replace(/[^\d]/g, '')
    const firmSize = typeof body.firmSize === 'string' ? body.firmSize.trim() : null
    const product = typeof body.product === 'string' ? body.product.trim() : null

    if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    if (phoneDigits.length < 10) return NextResponse.json({ error: 'A valid phone number is required' }, { status: 400 })

    const code = String(Math.floor(100000 + Math.random() * 900000))
    const lead = await prisma.demoRequest.create({
      data: {
        name, phone: phoneDigits, firmSize, product,
        otpHash: hash(code),
        otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    })

    // Best-effort — never blocks lead capture.
    await sendWhatsAppOtp(phoneDigits, code)

    // In dev (or when WhatsApp is unconfigured), surface the code so the flow
    // is testable without a live provider.
    return NextResponse.json({ id: lead.id, ...(isDev ? { devCode: code } : {}) })
  } catch (err) {
    console.error('demo-request error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// GET /api/demo-request — admin-only triage list.
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const requests = await prisma.demoRequest.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: { id: true, name: true, phone: true, firmSize: true, product: true, verified: true, verifiedAt: true, createdAt: true },
  })
  return NextResponse.json({ requests })
}
