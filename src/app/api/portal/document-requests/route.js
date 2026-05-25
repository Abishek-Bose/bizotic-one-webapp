import { NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'
import { uploadToS3, getPublicUrl } from '@/lib/s3'

// GET /api/portal/document-requests — this client's requests (open + history).
export async function GET() {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const requests = await prisma.documentRequest.findMany({
    where: scope,
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    take: 200,
  })
  return NextResponse.json({ requests })
}

// POST /api/portal/document-requests — client fulfils a request by uploading.
// multipart form: requestId, file
export async function POST(req) {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser) // { organizationId, clientId }

  const form = await req.formData()
  const requestId = form.get('requestId')
  const file = form.get('file')
  if (!requestId || typeof requestId !== 'string') return NextResponse.json({ error: 'requestId is required' }, { status: 400 })
  if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  // The request must belong to this client/org and be open.
  const request = await prisma.documentRequest.findFirst({
    where: { id: requestId, ...scope },
    select: { id: true, status: true },
  })
  if (!request) return NextResponse.json({ error: 'Request not found' }, { status: 404 })
  if (request.status !== 'OPEN') return NextResponse.json({ error: 'Request is not open' }, { status: 400 })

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
    select: { id: true, fileName: true, fileUrl: true },
  })

  const updated = await prisma.documentRequest.update({
    where: { id: requestId },
    data: { status: 'FULFILLED', fulfilledDocumentId: doc.id },
  })

  return NextResponse.json({ request: updated, document: doc }, { status: 201 })
}
