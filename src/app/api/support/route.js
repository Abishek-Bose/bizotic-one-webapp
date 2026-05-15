import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { sendSupportRequestEmail } from '@/lib/email'

// POST /api/support — user submits a support request from the in-app modal.
// Requester identity (name, email, role) is read from the session — never
// from the request body — so users cannot spoof another user's address.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const subject = (body.subject || '').trim()
    const message = (body.message || '').trim()

    if (!subject) return NextResponse.json({ error: 'Subject is required' }, { status: 400 })
    if (!message) return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    if (subject.length > 200) return NextResponse.json({ error: 'Subject is too long' }, { status: 400 })
    if (message.length > 5000) return NextResponse.json({ error: 'Message is too long' }, { status: 400 })

    const to = process.env.SUPPORT_EMAIL || process.env.SES_FROM_EMAIL
    if (!to) {
      console.error('Support email not configured (SUPPORT_EMAIL / SES_FROM_EMAIL missing)')
      return NextResponse.json({ error: 'Support is not configured. Please contact the administrator.' }, { status: 500 })
    }

    await sendSupportRequestEmail({
      to,
      requesterName: user.name,
      requesterEmail: user.email,
      requesterRole: user.role,
      subject,
      message,
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('POST /api/support error:', err)
    return NextResponse.json({ error: 'Failed to send support request' }, { status: 500 })
  }
}
