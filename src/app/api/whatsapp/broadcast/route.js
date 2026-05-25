import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { sendClientWhatsApp } from '@/lib/clientComms'
import { fillTemplate } from '@/lib/whatsappTemplates'

// POST /api/whatsapp/broadcast  { message, clientIds?, bdmId? }
// Bounded, opt-out-filtered, rate-aware sequential broadcast. Targets either an
// explicit client list or a segment (e.g. a BDM's clients), caps the batch, and
// logs each send via the central helper. Never an unbounded blast.
const MAX_BATCH = 200
const SEND_DELAY_MS = 250

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const db = forOrg(user.organizationId)
    const setting = await db.whatsAppSetting.findUnique({ where: { organizationId: user.organizationId } })
    if (!setting?.broadcastsEnabled) {
      return NextResponse.json({ error: 'Broadcasts are disabled for this workspace.' }, { status: 403 })
    }

    const { message, clientIds, bdmId } = await req.json().catch(() => ({}))
    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'message is required' }, { status: 400 })
    }

    // Build the recipient set (org-scoped via forOrg). Explicit IDs win;
    // otherwise an optional BDM segment; otherwise all clients with a phone.
    const where = { phone: { not: null } }
    if (Array.isArray(clientIds) && clientIds.length) where.id = { in: clientIds }
    else if (bdmId) where.bdmId = bdmId

    const clients = await db.client.findMany({
      where,
      select: { id: true, clientName: true, phone: true, email: true },
      take: MAX_BATCH + 1,
    })

    if (clients.length > MAX_BATCH) {
      return NextResponse.json({ error: `Too many recipients (max ${MAX_BATCH}). Narrow the segment.` }, { status: 400 })
    }

    const results = { total: clients.length, sent: 0, skipped: 0, failed: 0 }
    for (const client of clients) {
      const body = fillTemplate(message, { name: client.clientName })
      const res = await sendClientWhatsApp({
        organizationId: user.organizationId, client, template: 'broadcast', body,
        emailFallback: false, // broadcasts respect opt-out without emailing instead
      })
      if (res.sent) results.sent++
      else if (res.status === 'failed') results.failed++
      else results.skipped++
      await sleep(SEND_DELAY_MS)
    }

    return NextResponse.json({ ok: true, ...results })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
