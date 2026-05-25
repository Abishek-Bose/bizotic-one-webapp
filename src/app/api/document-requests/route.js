import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { notifyPortal } from '@/lib/portalNotify'

// GET /api/document-requests?clientId=... — staff list of a client's requests.
export async function GET(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'clients.view'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { searchParams } = new URL(req.url)
  const clientId = searchParams.get('clientId')
  if (!clientId) return NextResponse.json({ error: 'clientId is required' }, { status: 400 })

  const db = forOrg(user.organizationId)
  const requests = await db.documentRequest.findMany({
    where: { clientId },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })

  // Attach the linked document (if fulfilled) for display.
  const docIds = requests.map((r) => r.fulfilledDocumentId).filter(Boolean)
  const docs = docIds.length
    ? await db.clientDocument.findMany({ where: { id: { in: docIds } }, select: { id: true, fileName: true, fileUrl: true } })
    : []
  const docMap = Object.fromEntries(docs.map((d) => [d.id, d]))
  return NextResponse.json({
    requests: requests.map((r) => ({ ...r, fulfilledDocument: r.fulfilledDocumentId ? docMap[r.fulfilledDocumentId] || null : null })),
  })
}

// POST /api/document-requests — staff create a request for a client.
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'clients.edit'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { clientId, title, note, dueDate } = await req.json().catch(() => ({}))
  if (!clientId || !title?.trim()) {
    return NextResponse.json({ error: 'clientId and title are required' }, { status: 400 })
  }

  const db = forOrg(user.organizationId)
  const client = await db.client.findUnique({ where: { id: clientId }, select: { id: true } })
  if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })

  const request = await db.documentRequest.create({
    data: {
      clientId,
      title: title.trim(),
      note: note?.trim() || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      createdById: user.id,
    },
  })

  await notifyPortal({
    organizationId: user.organizationId,
    clientId,
    type: 'document_requested',
    title: 'Document requested',
    body: request.title,
    email: { title: request.title, dueDate: request.dueDate },
  })

  return NextResponse.json({ request }, { status: 201 })
}

// PATCH /api/document-requests — staff cancel a request  { id }
export async function PATCH(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'clients.edit'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await req.json().catch(() => ({}))
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

  const db = forOrg(user.organizationId)
  const existing = await db.documentRequest.findUnique({ where: { id }, select: { id: true, status: true } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (existing.status === 'FULFILLED') {
    return NextResponse.json({ error: 'Cannot cancel a fulfilled request' }, { status: 400 })
  }

  const request = await db.documentRequest.update({ where: { id }, data: { status: 'CANCELLED' } })
  return NextResponse.json({ request })
}
