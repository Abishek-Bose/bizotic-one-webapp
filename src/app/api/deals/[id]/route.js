import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { userHasPermission } from '@/lib/rbac'
const ALLOWED_STAGES = ['PROSPECTING', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'CLOSING', 'WON', 'LOST']
const ALLOWED_PIPELINES = ['SALES', 'MARKETING', 'EMAIL', 'CHATS', 'OPERATIONAL', 'OTHER']

export async function GET(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'deals.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const deal = await db.deal.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        client: { select: { id: true, clientName: true, clientShortCode: true } },
      },
    })
    if (!deal) return NextResponse.json({ error: 'Deal not found' }, { status: 404 })
    // Non-admin users can only view deals they own.
    if (!isAdmin(user) && deal.ownerId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json({ deal })
  } catch (err) {
    console.error('GET /api/deals/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'deals.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()
    const existing = await db.deal.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Deal not found' }, { status: 404 })

    if (body.stage && !ALLOWED_STAGES.includes(body.stage)) {
      return NextResponse.json({ error: 'Invalid stage' }, { status: 400 })
    }
    if (body.pipeline && !ALLOWED_PIPELINES.includes(body.pipeline)) {
      return NextResponse.json({ error: 'Invalid pipeline' }, { status: 400 })
    }
    const nextPipeline = body.pipeline !== undefined ? body.pipeline : existing.pipeline
    if (nextPipeline === 'OTHER') {
      const nextOther = body.pipelineOther !== undefined ? body.pipelineOther : existing.pipelineOther
      if (!nextOther?.trim()) {
        return NextResponse.json({ error: 'pipelineOther is required when pipeline is OTHER' }, { status: 400 })
      }
    }

    const data = {}
    if (body.name !== undefined) data.name = body.name
    if (body.value !== undefined) data.value = parseFloat(body.value)
    if (body.stage !== undefined) data.stage = body.stage
    if (body.pipeline !== undefined) data.pipeline = body.pipeline
    if (body.pipelineOther !== undefined || body.pipeline !== undefined) {
      data.pipelineOther = nextPipeline === 'OTHER' ? (body.pipelineOther ?? existing.pipelineOther)?.trim() : null
    }
    if (body.probability !== undefined) data.probability = parseInt(body.probability, 10)
    if (body.tags !== undefined) data.tags = body.tags || null
    if (body.ownerId !== undefined) data.ownerId = body.ownerId
    if (body.clientId !== undefined) data.clientId = body.clientId || null
    if (body.expectedCloseDate !== undefined) {
      data.expectedCloseDate = body.expectedCloseDate ? new Date(body.expectedCloseDate) : null
    }
    if (body.description !== undefined) data.description = body.description || null

    // Auto-set closedAt when transitioning to WON or LOST
    const becomingClosed =
      (data.stage === 'WON' || data.stage === 'LOST') &&
      existing.stage !== 'WON' &&
      existing.stage !== 'LOST'
    if (becomingClosed) data.closedAt = new Date()
    // Clear closedAt if moving back out of a closed stage
    const becomingOpen =
      data.stage && data.stage !== 'WON' && data.stage !== 'LOST' &&
      (existing.stage === 'WON' || existing.stage === 'LOST')
    if (becomingOpen) data.closedAt = null

    const deal = await db.deal.update({
      where: { id },
      data,
      include: {
        owner: { select: { id: true, name: true } },
        client: { select: { id: true, clientName: true, clientShortCode: true } },
      },
    })

    const stageChanged = data.stage && data.stage !== existing.stage
    await db.activity.create({
      data: {
        userId: user.id,
        dealId: deal.id,
        action: stageChanged ? 'DEAL_STAGE_CHANGED' : 'DEAL_UPDATED',
        details: stageChanged
          ? `Deal '${deal.name}' moved from ${existing.stage} to ${data.stage}`
          : `Deal '${deal.name}' updated`,
      },
    })

    return NextResponse.json({ deal })
  } catch (err) {
    console.error('PUT /api/deals/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'deals.delete'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.deal.findUnique({ where: { id }, select: { name: true } })
    if (!existing) return NextResponse.json({ error: 'Deal not found' }, { status: 404 })

    // Detach activities first (since dealId is a FK), then delete the deal.
    await db.activity.updateMany({ where: { dealId: id }, data: { dealId: null } })
    await db.deal.delete({ where: { id } })

    await db.activity.create({
      data: {
        userId: user.id,
        action: 'DEAL_DELETED',
        details: `Deal '${existing.name}' deleted`,
      },
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/deals/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
