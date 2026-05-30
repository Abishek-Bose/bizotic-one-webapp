import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { notify } from '@/lib/notify'

// GET /api/cron/dsc-expiry-alerts?key=<JWT_SECRET>
//
// Daily scan for DSC certificates that hit a notification window today.
// We don't spam — we only fire on these specific days-until-expiry:
//   30 days, 14 days, 7 days, 1 day, day-of, and once after expiry.
// Notifications go to the user who created the DSC entry (whoever logged
// it) AND the assigned BDM on the related client, deduped.
//
// Vercel Cron schedule: 0 3 * * * (daily at 03:00 UTC ≈ 08:30 IST). See
// vercel.json crons[].
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url)
    if (searchParams.get('key') !== process.env.JWT_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Today (UTC midnight). Vercel Cron fires in UTC; using a UTC anchor
    // avoids double-firing or missing a window when a server's local TZ
    // sits near the date boundary.
    const today = new Date()
    today.setUTCHours(0, 0, 0, 0)

    // Build the list of target dates we care about. Each is a [start, end)
    // UTC pair representing one calendar day.
    const ALERT_DAYS = [30, 14, 7, 1, 0, -1]
    const windows = ALERT_DAYS.map((d) => {
      const start = new Date(today)
      start.setUTCDate(start.getUTCDate() + d)
      const end = new Date(start)
      end.setUTCDate(end.getUTCDate() + 1)
      return { days: d, start, end }
    })

    let sent = 0
    let skipped = 0
    let failed = 0

    for (const w of windows) {
      // RENEWAL = the firm intends to renew it; NOT_RENEWAL means they've
      // explicitly opted out and we should stay quiet.
      const entries = await prisma.dscEntry.findMany({
        where: {
          validity: { gte: w.start, lt: w.end },
          status: 'RENEWAL',
        },
        include: {
          client: { select: { id: true, clientName: true, bdmId: true, organizationId: true } },
          createdBy: { select: { id: true, name: true, email: true, organizationId: true } },
        },
      })

      for (const entry of entries) {
        const orgId = entry.createdBy?.organizationId || entry.client?.organizationId
        if (!orgId) { skipped++; continue }

        // Dedup recipients: creator + the client's BDM, ignoring nulls.
        const recipientIds = new Set()
        if (entry.createdBy?.id) recipientIds.add(entry.createdBy.id)
        if (entry.client?.bdmId) recipientIds.add(entry.client.bdmId)

        for (const recipientId of recipientIds) {
          try {
            await notify({
              scope: 'user',
              recipientId,
              organizationId: orgId,
              event: 'DSC_EXPIRY_ALERT',
              context: {
                entry: {
                  id: entry.id,
                  validity: entry.validity,
                  dscClass: entry.dscClass,
                  type: entry.type,
                  client: { clientName: entry.client?.clientName || 'Unknown client' },
                },
                entries: [{
                  clientName: entry.client?.clientName || 'Unknown client',
                  dscClass: entry.dscClass,
                  type: entry.type,
                  validity: entry.validity,
                }],
                daysLeft: w.days,
              },
            })
            sent++
          } catch (e) {
            failed++
            console.error('DSC expiry notify failed:', e)
          }
        }
      }
    }

    return NextResponse.json({ success: true, sent, skipped, failed })
  } catch (err) {
    console.error('/api/cron/dsc-expiry-alerts error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
