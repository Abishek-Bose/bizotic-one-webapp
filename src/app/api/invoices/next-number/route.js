import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { generateInvoiceNumber } from '@/lib/invoiceNumber'

// GET /api/invoices/next-number?type=SALE_INVOICE
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type') || 'SALE_INVOICE'

    const number = await generateInvoiceNumber(type)
    return NextResponse.json({ number })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
