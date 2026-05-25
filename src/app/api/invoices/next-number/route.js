import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { generateInvoiceNumber } from '@/lib/invoiceNumber'

// GET /api/invoices/next-number?type=SALE_INVOICE
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type') || 'SALE_INVOICE'

    const number = await generateInvoiceNumber(type, db)
    return NextResponse.json({ number })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
