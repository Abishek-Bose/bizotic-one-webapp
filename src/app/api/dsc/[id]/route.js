import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'

const VALID_STATUS = new Set(['RENEWAL', 'NOT_RENEWAL'])

// PATCH /api/dsc/[id] — edit a DSC entry
export async function PATCH(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'dsc.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.dscEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (!isAdmin(user) && existing.createdById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const { clientId, type, dscClass, startingDate, validity, status } = body

    if (clientId) {
      const client = await db.client.findUnique({ where: { id: clientId } })
      if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    const entry = await db.dscEntry.update({
      where: { id },
      data: {
        ...(clientId ? { clientId } : {}),
        type: type !== undefined ? (type?.trim() || null) : existing.type,
        dscClass: dscClass !== undefined ? (dscClass?.trim() || null) : existing.dscClass,
        startingDate: startingDate !== undefined ? (startingDate ? new Date(startingDate) : null) : existing.startingDate,
        validity: validity !== undefined ? (validity ? new Date(validity) : null) : existing.validity,
        status: VALID_STATUS.has(status) ? status : existing.status,
      },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        createdBy: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ entry })
  } catch (err) {
    console.error('[dsc] PATCH error', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/dsc/[id]
export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'dsc.delete'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const entry = await db.dscEntry.findUnique({ where: { id } })
    if (!entry) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (!isAdmin(user) && entry.createdById !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await db.dscEntry.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[dsc] DELETE error', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
