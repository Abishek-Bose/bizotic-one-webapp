import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { sendClientWhatsApp, alreadyMessaged } from '@/lib/clientComms'
import { DEFAULT_TEMPLATES, fillTemplate } from '@/lib/whatsappTemplates'
import { isWhatsAppConfigured } from '@/lib/whatsapp'

// GET /api/cron/whatsapp-reminders?key=<JWT_SECRET>
// Daily key-gated job. For each org with the relevant automation enabled, sends
// GST-deadline reminders and overdue-invoice nudges to eligible clients, once
// per (client, template, period) — the WhatsAppMessage audit log is the
// idempotency guard, so the job is safe to re-run.
const REMIND_WINDOW_DAYS = 5

function ymd(d) { return new Date(d).toISOString().slice(0, 10) }
function ym(d) { return new Date(d).toISOString().slice(0, 7) }

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url)
    if (searchParams.get('key') !== process.env.JWT_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Sprint 5 hardening: no provider, no work. Pre-Sprint-5 the cron
    // would still iterate every org, write a 'failed' WhatsAppMessage row
    // per filing per day, and repeat tomorrow — daily forever. Now we
    // skip cleanly and surface the reason in the response so Vercel cron
    // logs explain why nothing happened.
    if (!isWhatsAppConfigured()) {
      return NextResponse.json({
        ok: true,
        skipped: 'provider_unconfigured',
        orgs: 0, remindersSent: 0, nudgesSent: 0,
      })
    }

    const now = new Date()
    const windowEnd = new Date(now)
    windowEnd.setDate(windowEnd.getDate() + REMIND_WINDOW_DAYS)

    const settings = await prisma.whatsAppSetting.findMany({
      where: { OR: [{ remindersEnabled: true }, { paymentNudgesEnabled: true }] },
    })

    const summary = { orgs: 0, remindersSent: 0, nudgesSent: 0, skipped: 0 }

    for (const s of settings) {
      const orgId = s.organizationId
      summary.orgs++
      const templates = (s.templates && typeof s.templates === 'object') ? s.templates : DEFAULT_TEMPLATES
      const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { name: true } })
      const firm = org?.name || ''

      // --- GST deadline reminders ---
      if (s.remindersEnabled) {
        const filings = await prisma.gstFilingEntry.findMany({
          where: {
            organizationId: orgId,
            status: { in: ['PENDING', 'OVERDUE'] },
            dueDate: { gte: now, lte: windowEnd },
            clientId: { not: null },
          },
          include: { client: { select: { id: true, clientName: true, phone: true, email: true } } },
        })
        for (const f of filings) {
          if (!f.client) continue
          const periodKey = `${f.filingType}:${ym(f.month)}`
          if (await alreadyMessaged({ organizationId: orgId, clientId: f.client.id, template: 'gst_deadline', periodKey })) {
            summary.skipped++
            continue
          }
          const body = fillTemplate(templates.gst_deadline || DEFAULT_TEMPLATES.gst_deadline, {
            name: f.client.clientName, form: f.filingType, period: ym(f.month), due: ymd(f.dueDate), firm,
          })
          // Sprint 4 PR 3: fall back to the filing row's own mobileNo when the
          // linked client record doesn't carry a phone yet. Common case for
          // imported / partially-onboarded clients. clientId stays real so the
          // consent + audit pipeline (clientComms.js) is unchanged.
          const clientForSend = { ...f.client, phone: f.client.phone || f.mobileNo || '' }
          const res = await sendClientWhatsApp({
            organizationId: orgId, client: clientForSend, template: 'gst_deadline', body, periodKey,
            emailSubject: 'GST filing deadline reminder',
          })
          if (res.sent) summary.remindersSent++
        }
      }

      // --- Overdue invoice nudges ---
      if (s.paymentNudgesEnabled) {
        const invoices = await prisma.invoice.findMany({
          where: {
            organizationId: orgId,
            status: { in: ['SENT', 'PARTIALLY_PAID', 'OVERDUE'] },
            dueDate: { lt: now },
          },
          include: { client: { select: { id: true, clientName: true, phone: true, email: true } } },
        })
        for (const inv of invoices) {
          if (!inv.client) continue
          const periodKey = `invoice:${inv.id}:${ym(now)}` // re-nudge at most once per month
          if (await alreadyMessaged({ organizationId: orgId, clientId: inv.client.id, template: 'payment_due', periodKey })) {
            summary.skipped++
            continue
          }
          const body = fillTemplate(templates.payment_due || DEFAULT_TEMPLATES.payment_due, {
            name: inv.client.clientName, invoice: inv.invoiceNumber, amount: `₹${inv.grandTotal}`, firm,
          })
          const res = await sendClientWhatsApp({
            organizationId: orgId, client: inv.client, template: 'payment_due', body, periodKey,
            emailSubject: 'Invoice payment reminder',
          })
          if (res.sent) summary.nudgesSent++
        }
      }
    }

    return NextResponse.json({ ok: true, ...summary })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
