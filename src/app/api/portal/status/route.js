import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'

// GET /api/portal/status — this client's GST filings + tasks, read-only.
export async function GET() {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser) // { organizationId, clientId }

  const [filings, tasks, client] = await Promise.all([
    prisma.gstFilingEntry.findMany({
      where: scope,
      orderBy: { month: 'desc' },
      take: 50,
      select: { id: true, filingType: true, month: true, dueDate: true, status: true, filedDate: true },
    }),
    prisma.task.findMany({
      where: scope,
      orderBy: { deadline: 'desc' },
      take: 50,
      select: { id: true, category: true, description: true, status: true, deadline: true, completedAt: true },
    }),
    prisma.client.findFirst({ where: { id: scope.clientId, organizationId: scope.organizationId }, select: { clientName: true } }),
  ])

  return NextResponse.json({ client, filings, tasks })
}
