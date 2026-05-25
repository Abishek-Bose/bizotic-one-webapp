import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { rowsToXlsxBuffer, xlsxResponse } from '@/lib/excel'
import { NextResponse } from 'next/server'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = forOrg(user.organizationId)

  const where = user.role === 'bdm' ? { bdmId: user.id } : {}
  const clients = await db.client.findMany({
    where,
    include: { bdm: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })

  const rows = clients.map(c => ({
    'Code':            c.clientShortCode,
    'Party Name':      c.clientName,
    'GSTIN':           c.gstin || '',
    'GST Reg Type':    c.gstRegistrationType || '',
    'State':           c.state || '',
    'Email':           c.email || '',
    'Phone':           c.phone || '',
    'Billing Address': c.billingAddress || '',
    'Shipping Address': c.shippingAddress || '',
    'Credit Limit':    c.creditLimit ?? '',
    'Opening Balance': c.openingBalance ?? 0,
    'BDM':             c.bdm?.name || '',
  }))

  const buffer = rowsToXlsxBuffer(rows, 'Parties')
  return xlsxResponse(buffer, `parties-${new Date().toISOString().slice(0, 10)}.xlsx`)
}
