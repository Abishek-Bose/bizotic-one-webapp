import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'
import { uploadToS3, getPublicUrl } from '@/lib/s3'

// GET /api/portal/documents — list this client's documents.
export async function GET() {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const documents = await prisma.clientDocument.findMany({
    where: scope,
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: { id: true, fileName: true, fileUrl: true, fileSize: true, uploadedByPortal: true, createdAt: true },
  })
  return NextResponse.json({ documents })
}

// POST /api/portal/documents — client uploads a document (multipart form).
export async function POST(req) {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const form = await req.formData()
  const file = form.get('file')
  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }
  const buffer = Buffer.from(await file.arrayBuffer())
  const safeName = String(file.name || 'document').replace(/[^\w.\-]+/g, '_')
  const key = `client-documents/${scope.organizationId}/${scope.clientId}/${crypto.randomUUID()}-${safeName}`

  await uploadToS3(buffer, key, file.type || 'application/octet-stream')

  const doc = await prisma.clientDocument.create({
    data: {
      organizationId: scope.organizationId,
      clientId: scope.clientId,
      fileUrl: getPublicUrl(key),
      fileKey: key,
      fileName: safeName,
      fileSize: buffer.length,
      uploadedByPortal: true,
    },
    select: { id: true, fileName: true, fileUrl: true, fileSize: true, createdAt: true, uploadedByPortal: true },
  })

  return NextResponse.json({ document: doc }, { status: 201 })
}
