import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9][A-Z][0-9A-Z]$/

// POST /api/gst-filings/sync/all
// Body: { fy }
// Iterates over every AccountingClient with a valid GSTIN and runs the
// per-GSTIN sync for the given financial year. Returns a per-client summary.
//
// We forward to the existing /api/gst-filings/sync endpoint internally so the
// detection / firmName backfill / variant logic stays in one place.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json().catch(() => ({}))
    const { fy } = body
    if (!fy || !/^\d{4}-\d{2}$/.test(fy)) {
      return NextResponse.json({ error: 'fy is required in "YYYY-YY" format (e.g. "2025-26")' }, { status: 400 })
    }

    const clients = await prisma.accountingClient.findMany({
      where: { gstin: { not: null } },
      select: { id: true, clientName: true, gstin: true },
    })

    // Filter to valid GSTINs only — a malformed value would just waste an API call.
    const valid = clients.filter(c => GSTIN_RE.test(String(c.gstin || '').toUpperCase().trim()))

    const baseUrl = req.nextUrl?.origin || new URL(req.url).origin
    const cookie = req.headers.get('cookie') || ''

    const perClient = []
    let totalUpdated = 0
    let totalUnmatched = 0
    let totalSkipped = 0
    let failedCount = 0

    // Sequential rather than parallel — Masters India rate-limits and we don't
    // want to thrash the auth token. ~1-2 sec per GSTIN is acceptable.
    for (const c of valid) {
      const gstin = c.gstin.toUpperCase().trim()
      try {
        const res = await fetch(`${baseUrl}/api/gst-filings/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', cookie },
          body: JSON.stringify({ accountingClientId: c.id, fy }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          failedCount++
          perClient.push({
            clientId: c.id,
            clientName: c.clientName,
            gstin,
            ok: false,
            error: data.error || `HTTP ${res.status}`,
          })
          continue
        }
        const updated = data.updated?.length || 0
        const unmatched = data.unmatched?.length || 0
        const skipped = data.skipped?.length || 0
        totalUpdated += updated
        totalUnmatched += unmatched
        totalSkipped += skipped
        perClient.push({
          clientId: c.id,
          clientName: c.clientName,
          gstin,
          ok: true,
          updated,
          unmatched,
          skipped,
          detectedVariant: data.detectedVariant,
          usedVariant: data.usedVariant,
        })
      } catch (err) {
        failedCount++
        perClient.push({
          clientId: c.id,
          clientName: c.clientName,
          gstin,
          ok: false,
          error: err.message || 'sync failed',
        })
      }
    }

    return NextResponse.json({
      fy,
      totalClients: clients.length,
      eligible: valid.length,
      synced: valid.length - failedCount,
      failed: failedCount,
      totalUpdated,
      totalUnmatched,
      totalSkipped,
      perClient,
    })
  } catch (err) {
    console.error('POST /api/gst-filings/sync/all error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
