import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { sendMail } from '@/lib/ses'
import { sendWhatsAppMessage } from '@/lib/whatsapp'
import { createNotification } from '@/lib/notifications'

// POST /api/notifications/test-channel  { channel: 'email'|'whatsapp'|'inApp', phone? }
// Admin "send a test" — fires a clearly-labelled test on the chosen channel to
// the calling admin so configuration can be verified without firing real events.
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'settings.edit'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { channel, phone } = await req.json().catch(() => ({}))
  if (!['email', 'whatsapp', 'inApp'].includes(channel)) {
    return NextResponse.json({ error: 'channel must be email | whatsapp | inApp' }, { status: 400 })
  }

  const stamp = new Date().toLocaleString('en-IN')
  try {
    if (channel === 'email') {
      if (!user.email) return NextResponse.json({ error: 'No email on file' }, { status: 400 })
      await sendMail({
        to: user.email,
        subject: '[Bizotic test] Notification channel test',
        html: `<p>This is a test email sent at <strong>${stamp}</strong> from the Bizotic notification settings page.</p><p>If you received this, your SES email delivery is working.</p>`,
      })
      return NextResponse.json({ ok: true, channel, sentTo: user.email })
    }
    if (channel === 'whatsapp') {
      const to = phone || user.phone
      if (!to) return NextResponse.json({ error: 'No phone number provided or on file' }, { status: 400 })
      const res = await sendWhatsAppMessage(to, `Bizotic test message — ${stamp}. WhatsApp delivery is working.`)
      return NextResponse.json({ ok: res.sent, channel, sentTo: to, reason: res.reason || null })
    }
    if (channel === 'inApp') {
      await createNotification({
        userId: user.id,
        type: 'TEST',
        title: 'Notification test',
        message: `Test fired at ${stamp}. Your in-app bell is working.`,
      })
      return NextResponse.json({ ok: true, channel })
    }
  } catch (err) {
    return NextResponse.json({ ok: false, channel, error: err?.message || 'Failed' }, { status: 502 })
  }
}
