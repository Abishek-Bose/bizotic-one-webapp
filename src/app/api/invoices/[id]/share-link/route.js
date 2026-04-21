import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// POST /api/invoices/[id]/share-link â€” generate (or rotate) the public token
export async function POST(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const invoice = await prisma.invoice.findUnique({ where: { id } })
  if (!invoice) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const token = invoice.publicToken || crypto.randomBytes(20).toString('hex')

  if (!invoice.publicToken) {
    await prisma.invoice.update({ where: { id }, data: { publicToken: token } })
  }

  return NextResponse.json({ token })
}

// DELETE /api/invoices/[id]/share-link â€” revoke the link
export async function DELETE(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  await prisma.invoice.update({ where: { id }, data: { publicToken: null } })
  return NextResponse.json({ success: true })
}
