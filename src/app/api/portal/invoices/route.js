import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'

// GET /api/portal/invoices — this client's invoices (list + downloadable PDF url).
export async function GET() {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const invoices = await prisma.invoice.findMany({
    where: { ...scope, documentType: 'SALE_INVOICE' },
    orderBy: { invoiceDate: 'desc' },
    take: 100,
    select: {
      id: true, invoiceNumber: true, invoiceDate: true, dueDate: true,
      grandTotal: true, status: true, pdfUrl: true,
    },
  })

  return NextResponse.json({ invoices })
}
