import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import nodemailer from 'nodemailer'

// POST /api/email/test — Send a test email (admin only)
export async function POST(req) {
  try {
    const decoded = await getAuthUser()
    if (!decoded || decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return NextResponse.json({ error: 'SMTP not configured. Set SMTP_USER and SMTP_PASS in .env' }, { status: 400 })
    }

    const { to } = await req.json()
    if (!to) {
      return NextResponse.json({ error: 'Recipient email is required' }, { status: 400 })
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'Bizotic <noreply@bizotic.com>',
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
