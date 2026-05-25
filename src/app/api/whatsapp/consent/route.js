import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// Staff-side opt-out management. Lists per-client consent and lets staff toggle
// it (e.g. recording a verbal opt-out request). Org-scoped via forOrg.

// GET /api/whatsapp/consent — opted-out clients for this org.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)
    const consents = await db.clientCommsConsent.findMany({
      where: { whatsappOptedOut: true },
      include: { client: { select: { id: true, clientName: true, phone: true } } },
      orderBy: { updatedAt: 'desc' },
    })
    return NextResponse.json({ consents })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}

// POST /api/whatsapp/consent  { clientId, whatsappOptedOut }
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { clientId, whatsappOptedOut } = await req.json().catch(() => ({}))
    if (!clientId) return NextResponse.json({ error: 'clientId is required' }, { status: 400 })
    const optedOut = whatsappOptedOut === true

    const db = forOrg(user.organizationId)
    // Confirm the client belongs to this org before writing consent.
    const client = await db.client.findUnique({ where: { id: clientId }, select: { id: true } })
    if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })

    const consent = await db.clientCommsConsent.upsert({
      where: { clientId },
      update: { whatsappOptedOut: optedOut, optedOutAt: optedOut ? new Date() : null },
      create: { clientId, whatsappOptedOut: optedOut, optedOutAt: optedOut ? new Date() : null },
    })
    return NextResponse.json({ consent })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
