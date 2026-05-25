import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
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

// admin & bdm have an invoice detail page; leader & member only a list.
function invoiceHrefForRole(user, id) {
  if (isAdmin(user)) return `/admin/billing/${id}`
  if (user.role === 'bdm') return `/bdm/billing/${id}`
  if (user.role === 'team_leader') return '/leader/billing'
  return '/member/billing'
}

export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const q = searchParams.get('q')?.trim()
    if (!q || q.length < 2) return NextResponse.json({ results: [] })

    const results = []

    // Clients — non-admin scoped to own (matches /api/clients ownership filter)
    const clientWhere = { clientName: { contains: q, mode: 'insensitive' } }
    if (!isAdmin(user)) clientWhere.bdmId = user.id
    const clients = await db.client.findMany({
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
    const tasks = await db.task.findMany({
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
    const leads = await db.lead.findMany({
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
    const deals = await db.deal.findMany({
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

    // Invoices — by invoice number. Org-scoped via forOrg.
    const invoices = await db.invoice.findMany({
      where: { invoiceNumber: { contains: q, mode: 'insensitive' } },
      select: { id: true, invoiceNumber: true, grandTotal: true, client: { select: { clientName: true } } },
      orderBy: { invoiceDate: 'desc' },
      take: 5,
    })
    invoices.forEach(inv => results.push({
      type: 'Invoice',
      title: inv.invoiceNumber,
      subtitle: inv.client?.clientName || '',
      href: invoiceHrefForRole(user, inv.id),
    }))

    // Clients by GSTIN — same ownership scoping as the name search above.
    const gstinClientWhere = { gstin: { contains: q, mode: 'insensitive' } }
    if (!isAdmin(user)) gstinClientWhere.bdmId = user.id
    const gstinClients = await db.client.findMany({
      where: gstinClientWhere,
      select: { id: true, clientName: true, gstin: true },
      take: 5,
    })
    gstinClients.forEach(c => results.push({
      type: 'GSTIN',
      title: c.gstin,
      subtitle: c.clientName,
      href: `/app/clients?selected=${c.id}`,
    }))

    // Accounting clients by GSTIN or name — admin-only register.
    if (isAdmin(user)) {
      const acctClients = await db.accountingClient.findMany({
        where: {
          OR: [
            { gstin: { contains: q, mode: 'insensitive' } },
            { clientName: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, clientName: true, gstin: true },
        take: 5,
      })
      acctClients.forEach(c => results.push({
        type: 'Accounting client',
        title: c.clientName,
        subtitle: c.gstin || '',
        href: '/admin/accounting-clients',
      }))
    }

    return NextResponse.json({ results })
  } catch (err) {
    console.error('GET /api/search error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
