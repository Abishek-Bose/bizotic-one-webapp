import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// GET /api/search?q=keyword — searches clients, tasks, leads, deals across modules.
// Results scoped by role (non-admin sees only their own data). All entity links
// point at the shared /app/... routes when applicable so a member or leader
// clicking a result lands on a page they can actually access.
function tasksHrefForRole(user) {
  if (isAdmin(user)) return '/admin/tasks'
  if (user.role === 'bdm') return '/bdm/tasks'
  if (user.role === 'team_leader') return '/leader/tasks'
  return '/member/tasks'
}

export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const q = searchParams.get('q')?.trim()
    if (!q || q.length < 2) return NextResponse.json({ results: [] })

    const results = []

    // Clients — non-admin scoped to own (matches /api/clients ownership filter)
    const clientWhere = { clientName: { contains: q, mode: 'insensitive' } }
    if (!isAdmin(user)) clientWhere.bdmId = user.id
    const clients = await prisma.client.findMany({
      where: clientWhere,
      select: { id: true, clientName: true, clientShortCode: true },
      take: 5,
    })
    clients.forEach(c => results.push({
      type: 'Client',
      title: c.clientName,
      subtitle: c.clientShortCode,
      href: `/app/clients?selected=${c.id}`,
    }))

    // Tasks — non-admin sees tasks they created OR were assigned (matches /api/tasks)
    const taskWhere = {
      OR: [
        { category: { contains: q, mode: 'insensitive' } },
        { client: { clientName: { contains: q, mode: 'insensitive' } } },
      ],
    }
    if (!isAdmin(user)) {
      taskWhere.AND = [{
        OR: [
          { assignedById: user.id },
          { teamLeaderId: user.id },
        ],
      }]
    }
    const tasks = await prisma.task.findMany({
      where: taskWhere,
      select: { id: true, category: true, client: { select: { clientName: true } } },
      take: 5,
    })
    const tasksHref = tasksHrefForRole(user)
    tasks.forEach(t => results.push({
      type: 'Task',
      title: t.category,
      subtitle: t.client?.clientName || '',
      href: tasksHref,
    }))

    // Leads — every authenticated role with leads.view sees their own leads
    const leadWhere = {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { company: { contains: q, mode: 'insensitive' } },
      ],
    }
    if (!isAdmin(user)) leadWhere.assignedToId = user.id
    const leads = await prisma.lead.findMany({
      where: leadWhere,
      select: { id: true, name: true, company: true },
      take: 5,
    })
    leads.forEach(l => results.push({
      type: 'Lead',
      title: l.name,
      subtitle: l.company || '',
      href: `/app/leads/${l.id}`,
    }))

    // Deals — same scoping
    const dealWhere = { name: { contains: q, mode: 'insensitive' } }
    if (!isAdmin(user)) dealWhere.ownerId = user.id
    const deals = await prisma.deal.findMany({
      where: dealWhere,
      select: { id: true, name: true, stage: true },
      take: 5,
    })
    deals.forEach(d => results.push({
      type: 'Deal',
      title: d.name,
      subtitle: d.stage,
      href: `/app/deals?selected=${d.id}`,
    }))

    return NextResponse.json({ results })
  } catch (err) {
    console.error('GET /api/search error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
