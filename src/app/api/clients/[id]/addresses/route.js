import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/clients/[id]/addresses
export async function GET(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = forOrg(user.organizationId)

  const addresses = await db.partyAddress.findMany({
    where: { clientId: id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  })
  return NextResponse.json({ addresses })
}

// POST /api/clients/[id]/addresses â€” create new address
export async function POST(req, { params }) {
  try {
    const { id } = await params
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { label, address, isDefault = false } = await req.json()
    if (!label?.trim() || !address?.trim()) {
      return NextResponse.json({ error: 'Label and address are required' }, { status: 400 })
    }

    if (isDefault) {
      await db.partyAddress.updateMany({
        where: { clientId: id, isDefault: true },
        data: { isDefault: false },
      })
    }

    const created = await db.partyAddress.create({
      data: { clientId: id, label: label.trim(), address: address.trim(), isDefault },
    })
    return NextResponse.json({ address: created }, { status: 201 })
  } catch (err) {
    console.error('Create address error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
