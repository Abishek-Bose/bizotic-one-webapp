// Phase 9 — unified notification dispatcher.
//
// notify({ scope, recipientId, organizationId, event, context })
//
// Resolves the recipient's effective channel preferences (per-recipient row
// → org-default row → catalog default), AND-s with org-level toggles where
// applicable (Phase 4 WhatsAppSetting, ClientCommsConsent hard-cut), and
// fans out across the enabled channels via the existing channel libs.
//
// NEVER THROWS — mirrors the soft-fail contract of triggerPusher /
// notifyPortal / sendClientWhatsApp. A failure on one channel does not block
// the other channels or the caller's request.
//
// Transactional sends (auth, OTP, portal invite, trial drip, demo lead,
// signup verification) DO NOT come through here — they bypass preferences.
import prisma from '@/lib/prisma'
import { EVENTS } from '@/lib/notificationEvents'
import { createNotification } from '@/lib/notifications'
import { sendClientWhatsApp } from '@/lib/clientComms'

export async function notify({ scope, recipientId, organizationId, event, context = {} } = {}) {
  if (!scope || !recipientId || !organizationId || !event) {
    console.warn('[notify] missing required args', { scope, recipientId, organizationId, event })
    return
  }
  const def = EVENTS[event]
  if (!def) {
    console.warn('[notify] unknown event', event)
    return
  }
  // The catalog uses `audience: 'staff' | 'client'` for the settings-matrix
  // grouping, while callers pass `scope: 'user' | 'client'` because that's
  // also what loadRecipient() and the in-app branch downstream key off.
  // Map the two vocabularies so a staff-audience event called with
  // scope:'user' isn't silently dropped (pre-Sprint-4 this check rejected
  // every staff notify call — caught by the DSC PR smoke test).
  const SCOPE_BY_AUDIENCE = { staff: 'user', client: 'client' }
  if (SCOPE_BY_AUDIENCE[def.audience] !== scope) {
    console.warn('[notify] event/scope mismatch', { event, scope, audience: def.audience })
    return
  }

  const channels = await resolveChannels({ organizationId, scope, recipientId, event, def })

  // Load the recipient row (for email + name) when email is enabled.
  let recipient = context.recipient
  if (channels.email && !recipient) {
    recipient = await loadRecipient(scope, recipientId, organizationId).catch(() => null)
  }

  // In-app — non-blocking via try/catch.
  if (channels.inApp && def.buildInApp) {
    try {
      const built = def.buildInApp(context)
      if (built && scope === 'user') {
        await createNotification({ userId: recipientId, ...built })
      }
      // For 'client' scope the in-app feed lives in PortalNotification; the
      // doc/filing call sites still call notifyPortal directly to write that
      // row (see Phase 6). notify() leaves that path alone.
    } catch (err) {
      console.error('[notify] inApp failed (non-fatal):', err?.message || err)
    }
  }

  // Email — non-blocking.
  if (channels.email && def.sendEmail && recipient?.email) {
    try {
      await def.sendEmail({ recipient, context })
    } catch (err) {
      console.error('[notify] email failed (non-fatal):', err?.message || err)
    }
  }

  // WhatsApp — client-scope only; routed through the consent/audit/fallback helper.
  if (channels.whatsapp && scope === 'client' && context.client && context.whatsappBody) {
    try {
      await sendClientWhatsApp({
        organizationId,
        client: context.client,
        template: event.toLowerCase(),
        body: context.whatsappBody,
        emailFallback: false, // notify() owns the email decision via channels.email
      })
    } catch (err) {
      console.error('[notify] whatsapp failed (non-fatal):', err?.message || err)
    }
  }
}

// Resolve channels for one (scope, recipient, event) — never throws.
async function resolveChannels({ organizationId, scope, recipientId, event, def }) {
  let perRecipient = null
  let orgDefault = null
  try {
    const rows = await prisma.notificationPreference.findMany({
      where: {
        organizationId,
        scope,
        eventType: event,
        OR: [{ recipientId }, { recipientId: null }],
      },
    })
    for (const r of rows) {
      if (r.recipientId === recipientId) perRecipient = r
      else if (r.recipientId === null) orgDefault = r
    }
  } catch (err) {
    console.error('[notify] preference lookup failed, using catalog defaults:', err?.message || err)
  }
  const base = perRecipient || orgDefault || def.defaultChannels
  let channels = {
    inApp: !!base.inApp,
    email: !!base.email,
    whatsapp: !!base.whatsapp,
  }

  // Hard cuts.
  if (scope === 'client' && channels.whatsapp) {
    // Honour the legacy global WhatsApp opt-out (Phase 4).
    try {
      const consent = await prisma.clientCommsConsent.findUnique({
        where: { clientId: recipientId },
        select: { whatsappOptedOut: true },
      })
      if (consent?.whatsappOptedOut) channels.whatsapp = false
    } catch { /* ignore */ }
  }

  return channels
}

async function loadRecipient(scope, recipientId, organizationId) {
  if (scope === 'user') {
    return prisma.user.findFirst({
      where: { id: recipientId, organizationId },
      select: { id: true, name: true, email: true },
    })
  }
  // 'client' — load the first active portal user for the client.
  const pu = await prisma.clientPortalUser.findFirst({
    where: { clientId: recipientId, organizationId, isActive: true },
    select: { email: true },
    orderBy: { createdAt: 'asc' },
  })
  if (pu?.email) return { id: recipientId, email: pu.email, name: '' }
  return null
}

// Used by the migration to send the same event to many recipients
// (e.g. "leave applied" → all admins).
export async function notifyMany({ scope, recipientIds, organizationId, event, context }) {
  await Promise.all(
    (recipientIds || []).map((id) => notify({ scope, recipientId: id, organizationId, event, context })),
  )
}
