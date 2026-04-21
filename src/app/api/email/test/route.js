import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { sendMail } from '@/lib/ses'

// POST /api/email/test — Send a test email (admin only)
export async function POST(req) {
  try {
    const decoded = await getAuthUser()
    if (!decoded || !isAdmin(decoded)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    if (!process.env.AWS_REGION || !process.env.SES_FROM_EMAIL) {
      return NextResponse.json({ error: 'Email not configured. Set AWS_REGION and SES_FROM_EMAIL in .env' }, { status: 400 })
    }

    const { to } = await req.json()
    if (!to) {
      return NextResponse.json({ error: 'Recipient email is required' }, { status: 400 })
    }

    await sendMail({
      to,
      subject: 'Bizotic — Test Email',
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #18181b; padding: 20px 24px; border-radius: 12px 12px 0 0;">
            <h1 style="color: #fff; font-size: 18px; margin: 0;">Bizotic</h1>
          </div>
          <div style="border: 1px solid #e4e4e7; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
            <h2 style="color: #18181b; font-size: 16px; margin: 0 0 16px;">Test Email</h2>
            <p style="color: #52525b; font-size: 14px;">
              If you're reading this, your email configuration is working correctly.
            </p>
            <p style="color: #a1a1aa; font-size: 12px; margin-top: 24px;">
              Sent from Bizotic WebApp
            </p>
          </div>
        </div>
      `,
    })

    return NextResponse.json({ success: true, message: 'Test email sent' })
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to send test email' }, { status: 500 })
  }
}
