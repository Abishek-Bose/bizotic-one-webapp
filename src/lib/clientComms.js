// Central outbound-to-client WhatsApp helper. Every automated or broadcast
// message goes through here so consent, audit, and the never-throws contract
// are enforced in one place (design decision 5).
//
// Flow: check per-client opt-out → send via src/lib/whatsapp.js → write a
// WhatsAppMessage audit row. Opted-out (or unreachable) clients are skipped and
// optionally emailed instead. Never throws — a messaging failure must not break
// the caller (cron run, broadcast loop).
import prisma from '@/lib/prisma'
import { sendWhatsAppMessage } from '@/lib/whatsapp'
import { sendMail } from '@/lib/ses'

// Returns { status, sent } where status is one of:
//   'sent' | 'failed' | 'skipped_optout' | 'skipped_no_number'
export async function sendClientWhatsApp({ organizationId, client, template, body, periodKey, emailFallback = true, emailSubject } = {}) {
  if (!organizationId || !client) return { status: 'failed', sent: false }

  const toNumber = client.phone || ''
  let status = 'queued'

  // Consent check.
  const consent = await prisma.clientCommsConsent
    .findUnique({ where: { clientId: client.id }, select: { whatsappOptedOut: true } })
    .catch(() => null)
  const optedOut = consent?.whatsappOptedOut === true

  if (optedOut) {
    status = 'skipped_optout'
  } else if (!toNumber) {
    status = 'skipped_no_number'
  } else {
    const res = await sendWhatsAppMessage(toNumber, body)
    status = res.sent ? 'sent' : 'failed'
  }

  // Email fallback for opted-out / unreachable clients.
  if ((status === 'skipped_optout' || status === 'skipped_no_number') && emailFallback && client.email) {
    await sendMail({
      to: client.email,
      subject: emailSubject || 'A message from your accountant',
      html: `<p>${String(body || '').replace(/\n/g, '<br/>')}</p>`,
    }).catch(() => {})
  }

  // Audit row (best-effort).
  await prisma.whatsAppMessage
    .create({
      data: { organizationId, clientId: client.id, toNumber: toNumber || '—', template, body: body || null, status, periodKey: periodKey || null },
    })
    .catch((err) => console.error('[clientComms] audit log failed (non-fatal):', err?.message || err))

  return { status, sent: status === 'sent' }
}

// Has this (client, template, period) already been messaged? Used by the
// reminders cron as its idempotency guard.
export async function alreadyMessaged({ organizationId, clientId, template, periodKey }) {
  const existing = await prisma.whatsAppMessage.findFirst({
    where: { organizationId, clientId, template, periodKey, status: { in: ['sent', 'skipped_optout'] } },
    select: { id: true },
  })
  return Boolean(existing)
}
