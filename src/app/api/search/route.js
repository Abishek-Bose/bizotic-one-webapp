import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/search?q=keyword — searches clients, tasks, leads, deals across modules.
// Results scoped by role (BDM sees only their own data).
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const q = searchParams.get('q')?.trim()
    if (!q || q.length < 2) return NextResponse.json({ results: [] })

    const results = []

    // Clients
    const clientWhere = { clientName: { contains: q, mode: 'insensitive' } }
    if (user.role === 'bdm') clientWhere.bdmId = user.id
    const clients = await prisma.client.findMany({
      where: clientWhere,
      select: { id: true, clientName: true, clientShortCode: true },
      take: 5,
    })
    const roleBase = isAdmin(user) ? '/admin' : user.role === 'bdm' ? '/bdm' : user.role === 'team_leader' ? '/leader' : '/member'
    clients.forEach(c => results.push({
      type: 'Client',
      title: c.clientName,
      subtitle: c.clientShortCode,
      href: `${roleBase}/clients`,
    }))

    // Tasks
    const taskWhere = {
      OR: [
        { category: { contains: q, mode: 'insensitive' } },
        { client: { clientName: { contains: q, mode: 'insensitive' } } },
      ],
    }
    if (user.role === 'bdm') taskWhere.assignedById = user.id
    else if (user.role === 'team_leader') taskWhere.teamLeaderId = user.id
    else if (user.role === 'team_member') taskWhere.teamLeaderId = user.id
    const tasks = await prisma.task.findMany({
      where: taskWhere,
      select: { id: true, category: true, client: { select: { clientName: true } } },
      take: 5,
    })
    tasks.forEach(t => results.push({
      type: 'Task',
      title: t.category,
      subtitle: t.client?.clientName || '',
      href: `${roleBase}/tasks`,
    }))

    // Leads (admin + bdm only)
    if (isAdmin(user) || user.role === 'bdm') {
      const leadWhere = {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { company: { contains: q, mode: 'insensitive' } },
        ],
      }
      if (user.role === 'bdm') leadWhere.assignedToId = user.id
      const leads = await prisma.lead.findMany({
        where: leadWhere,
        select: { id: true, name: true, company: true },
        take: 5,
      })
      leads.forEach(l => results.push({
        type: 'Lead',
        title: l.name,
        subtitle: l.company || '',
        href: `${roleBase}/leads`,
      }))
    }

    // Deals (admin + bdm only)
    if (isAdmin(user) || user.role === 'bdm') {
      const dealWhere = { name: { contains: q, mode: 'insensitive' } }
      if (user.role === 'bdm') dealWhere.ownerId = user.id
      const deals = await prisma.deal.findMany({
        where: dealWhere,
        select: { id: true, name: true, stage: true },
        take: 5,
      })
      deals.forEach(d => results.push({
        type: 'Deal',
        title: d.name,
        subtitle: d.stage,
        href: `${roleBase}/deals`,
      }))
    }

    return NextResponse.json({ results })
  } catch (err) {
    console.error('GET /api/search error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
