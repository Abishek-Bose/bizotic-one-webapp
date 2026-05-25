import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// PATCH /api/clients/[id]/addresses/[addrId]
export async function PATCH(req, { params }) {
  const { id, addrId } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const db = forOrg(user.organizationId)

  const body = await req.json()
  const data = {}
  if (body.label !== undefined)   data.label = body.label.trim()
  if (body.address !== undefined) data.address = body.address.trim()
  if (body.isDefault === true) {
    await db.partyAddress.updateMany({ where: { clientId: id, isDefault: true }, data: { isDefault: false } })
    data.isDefault = true
  }

  const updated = await db.partyAddress.update({ where: { id: addrId }, data })
  return NextResponse.json({ address: updated })
}

// DELETE /api/clients/[id]/addresses/[addrId]
export async function DELETE(_req, { params }) {
  const { addrId } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const db = forOrg(user.organizationId)
  await db.partyAddress.delete({ where: { id: addrId } })
  return NextResponse.json({ success: true })
}
