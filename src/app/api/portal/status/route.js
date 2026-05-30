import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'

// GET /api/portal/status — everything-at-a-glance feed for the portal home.
// Returns the client's name, GST filings, in-progress tasks, OPEN document
// requests, outstanding invoices (with running total), recent shared files,
// and a few summary counts the index dashboard surfaces as cards.
//
// All queries are scoped to (organizationId, clientId) via portalScope().
export async function GET() {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser) // { organizationId, clientId }

  const [filings, tasks, openRequests, outstandingInvoices, recentDocuments, client] = await Promise.all([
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
    prisma.documentRequest.findMany({
      where: { ...scope, status: 'OPEN' },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
      take: 20,
      select: { id: true, title: true, dueDate: true },
    }),
    prisma.invoice.findMany({
      where: {
        ...scope,
        status: { in: ['SENT', 'PARTIALLY_PAID', 'OVERDUE'] },
      },
      orderBy: { dueDate: 'asc' },
      take: 20,
      select: { id: true, invoiceNumber: true, grandTotal: true, status: true, dueDate: true },
    }),
    prisma.clientDocument.findMany({
      // Only files the firm shared with the client — uploadedByPortal=false
      // means "uploaded by staff to the client", which is what makes a useful
      // "recently shared with you" panel.
      where: { ...scope, uploadedByPortal: false },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, fileName: true, fileUrl: true, createdAt: true },
    }),
    prisma.client.findFirst({
      where: { id: scope.clientId, organizationId: scope.organizationId },
      select: { clientName: true },
    }),
  ])

  const outstandingTotal = outstandingInvoices.reduce((sum, inv) => sum + Number(inv.grandTotal || 0), 0)

  const summary = {
    openRequests: openRequests.length,
    outstandingInvoices: outstandingInvoices.length,
    outstandingTotal,
    activeTasks: tasks.filter((t) => t.status !== 'COMPLETED').length,
  }

  return NextResponse.json({
    client,
    filings,
    tasks,
    openRequests,
    outstandingInvoices,
    recentDocuments,
    summary,
  })
}
