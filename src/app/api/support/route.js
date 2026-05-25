import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { sendSupportRequestEmail } from '@/lib/email'

export const runtime = 'nodejs'

// POST /api/support — records a support request as a SupportTicket and emails
// it to the support inbox. Available to any authenticated user; no extra
// permission gate. The requester's name/email/role come from the session,
// not the request body. Admins monitor the tickets at /admin/support-tickets.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json().catch(() => ({}))
    const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
    const message = typeof body.message === 'string' ? body.message.trim() : ''

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }
    if (message.length > 4000) {
      return NextResponse.json({ error: 'Message is too long (max 4000 characters)' }, { status: 400 })
    }

    // Persist the ticket first — it's the record admins monitor. If this
    // fails the request fails; the email below is best-effort on top.
    const ticket = await db.supportTicket.create({
      data: {
        subject: subject.slice(0, 150) || null,
        message,
        requesterId: user.id,
        requesterName: user.name || 'Unknown',
        requesterEmail: user.email || null,
        requesterRole: user.role || null,
      },
    })

    // Dedicated SUPPORT_EMAIL if set, otherwise reuse the SES sender address.
    // Email is best-effort: a missing config doesn't lose the ticket.
    const to = process.env.SUPPORT_EMAIL || process.env.SES_FROM_EMAIL
    if (to) {
      await sendSupportRequestEmail({
        to,
        requesterName: user.name || 'Unknown',
        requesterEmail: user.email || '—',
        requesterRole: user.role || '—',
        subject: subject.slice(0, 150),
        message,
      })
    } else {
      console.warn('[support] no SUPPORT_EMAIL / SES_FROM_EMAIL — ticket saved, email skipped')
    }

    return NextResponse.json({ success: true, ticketId: ticket.id })
  } catch (err) {
    console.error('POST /api/support error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
