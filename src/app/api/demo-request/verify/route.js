import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { sendWhatsAppMessage } from '@/lib/whatsapp'
import { sendDemoSalesAlert } from '@/lib/email'

const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex')

// POST /api/demo-request/verify — public. Confirm the OTP, then notify sales.
export async function POST(req) {
  try {
    const { id, code } = await req.json()
    if (!id || !code) return NextResponse.json({ error: 'Missing code' }, { status: 400 })

    const lead = await prisma.demoRequest.findUnique({ where: { id } })
    if (!lead || !lead.otpHash || !lead.otpExpiresAt) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    }
    if (lead.verified) return NextResponse.json({ success: true, alreadyVerified: true })
    if (lead.otpExpiresAt < new Date()) return NextResponse.json({ error: 'Code expired' }, { status: 400 })
    if (lead.otpHash !== hash(code)) return NextResponse.json({ error: 'Incorrect code' }, { status: 400 })

    await prisma.demoRequest.update({
      where: { id },
      data: { verified: true, verifiedAt: new Date(), otpHash: null, otpExpiresAt: null },
    })

    // Notify sales — both best-effort, never block the response.
    const salesNumber = process.env.SALES_WHATSAPP_NUMBER
    const salesEmail = process.env.SALES_NOTIFY_EMAIL
    if (salesNumber) {
      sendWhatsAppMessage(salesNumber, `New demo request: ${lead.name} (${lead.phone}), firm size ${lead.firmSize || '—'}, interested in ${lead.product || '—'}.`).catch(() => {})
    }
    if (salesEmail) {
      sendDemoSalesAlert({ to: salesEmail, lead }).catch(() => {})
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('demo-request verify error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
