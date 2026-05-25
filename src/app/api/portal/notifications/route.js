import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'

// GET /api/portal/notifications        — list this client's notifications
// GET /api/portal/notifications?unreadCount=1 — just the unread count (for the bell)
export async function GET(req) {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const { searchParams } = new URL(req.url)
  if (searchParams.get('unreadCount')) {
    const unread = await prisma.portalNotification.count({ where: { ...scope, readAt: null } })
    return NextResponse.json({ unread })
  }

  const [notifications, unread] = await Promise.all([
    prisma.portalNotification.findMany({
      where: scope,
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.portalNotification.count({ where: { ...scope, readAt: null } }),
  ])
  return NextResponse.json({ notifications, unread })
}

// POST /api/portal/notifications — mark read.  { id } marks one; {} marks all.
export async function POST(req) {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const { id } = await req.json().catch(() => ({}))
  const where = id ? { id, ...scope } : { ...scope, readAt: null }
  const result = await prisma.portalNotification.updateMany({ where, data: { readAt: new Date() } })
  return NextResponse.json({ updated: result.count })
}
