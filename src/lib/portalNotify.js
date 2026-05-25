// Portal notification helper. Writes a PortalNotification (the in-portal feed
// entry — always, unconditional) and, for high-signal events, emails the
// client's portal account via SES — but only when the client's notification
// preferences (Phase 9) enable email for that event. Never throws.
import prisma from '@/lib/prisma'
import { sendPortalDocumentShared, sendPortalDocumentRequested } from '@/lib/email'
import { EVENTS } from '@/lib/notificationEvents'

// Map portal-feed type strings → catalog event keys (Phase 9).
const TYPE_TO_EVENT = {
  document_shared: 'DOCUMENT_SHARED',
  document_requested: 'DOCUMENT_REQUESTED',
  filing_filed: 'FILING_FILED',
  filing_overdue: 'FILING_OVERDUE',
}
const EMAIL_TYPES = new Set(['document_shared', 'document_requested'])

// Resolve whether email is enabled for a client+event (per-client → org-default
// → catalog default). Never throws; on lookup error falls back to catalog default.
async function emailEnabled(organizationId, clientId, eventKey) {
  const def = EVENTS[eventKey]
  try {
    const rows = await prisma.notificationPreference.findMany({
      where: {
        organizationId, scope: 'client', eventType: eventKey,
        OR: [{ recipientId: clientId }, { recipientId: null }],
      },
    })
    let perClient = null, orgDefault = null
    for (const r of rows) {
      if (r.recipientId === clientId) perClient = r
      else if (r.recipientId === null) orgDefault = r
    }
    const base = perClient || orgDefault
    if (base) return !!base.email
  } catch { /* fall through */ }
  return !!def?.defaultChannels?.email
}

// type: 'document_shared' | 'document_requested' | 'filing_filed' | 'filing_overdue'
export async function notifyPortal({ organizationId, clientId, type, title, body, email = {} } = {}) {
  if (!organizationId || !clientId || !type) return

  // Feed write — always.
  try {
    await prisma.portalNotification.create({
      data: { organizationId, clientId, type, title: title || '', body: body || null },
    })
  } catch (err) {
    console.error('[portalNotify] feed write failed (non-fatal):', err?.message || err)
  }

  if (!EMAIL_TYPES.has(type)) return

  // Email — gated by client preferences (Phase 9).
  const eventKey = TYPE_TO_EVENT[type]
  if (eventKey && !(await emailEnabled(organizationId, clientId, eventKey))) return

  try {
    const [portalUser, client, org] = await Promise.all([
      prisma.clientPortalUser.findFirst({
        where: { organizationId, clientId, isActive: true },
        select: { email: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.client.findFirst({ where: { id: clientId, organizationId }, select: { clientName: true } }),
      prisma.organization.findUnique({ where: { id: organizationId }, select: { name: true } }),
    ])
    if (!portalUser?.email) return
    const common = { to: portalUser.email, clientName: client?.clientName, firmName: org?.name }
    if (type === 'document_shared') {
      await sendPortalDocumentShared({ ...common, fileName: email.fileName })
    } else if (type === 'document_requested') {
      await sendPortalDocumentRequested({ ...common, title: email.title || title, dueDate: email.dueDate })
    }
  } catch (err) {
    console.error('[portalNotify] email failed (non-fatal):', err?.message || err)
  }
}
