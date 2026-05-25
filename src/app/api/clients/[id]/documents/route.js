import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { uploadToS3, getPublicUrl } from '@/lib/s3'
import { notifyPortal } from '@/lib/portalNotify'

// GET /api/clients/[id]/documents — staff list of a client's portal documents.
export async function GET(_req, { params }) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'clients.view'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await params
  const db = forOrg(user.organizationId)

  // Confirm the client is in this org (scoped).
  const client = await db.client.findUnique({ where: { id }, select: { id: true } })
  if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })

  const documents = await db.clientDocument.findMany({
    where: { clientId: id },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: { id: true, fileName: true, fileUrl: true, fileSize: true, uploadedByPortal: true, createdAt: true },
  })
  return NextResponse.json({ documents })
}

// POST /api/clients/[id]/documents — staff uploads a document for a client.
export async function POST(req, { params }) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'clients.edit'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await params
  const db = forOrg(user.organizationId)

  const client = await db.client.findUnique({ where: { id }, select: { id: true } })
  if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })

  const form = await req.formData()
  const file = form.get('file')
  if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  const safeName = String(file.name || 'document').replace(/[^\w.\-]+/g, '_')
  const key = `client-documents/${user.organizationId}/${id}/${crypto.randomUUID()}-${safeName}`
  await uploadToS3(buffer, key, file.type || 'application/octet-stream')

  const doc = await db.clientDocument.create({
    data: {
      clientId: id,
      fileUrl: getPublicUrl(key),
      fileKey: key,
      fileName: safeName,
      fileSize: buffer.length,
      uploadedByPortal: false,
    },
    select: { id: true, fileName: true, fileUrl: true, fileSize: true, uploadedByPortal: true, createdAt: true },
  })

  // Tell the client a document was shared (feed + email; never-throws).
  await notifyPortal({
    organizationId: user.organizationId,
    clientId: id,
    type: 'document_shared',
    title: 'New document shared',
    body: doc.fileName,
    email: { fileName: doc.fileName },
  })

  return NextResponse.json({ document: doc }, { status: 201 })
}
