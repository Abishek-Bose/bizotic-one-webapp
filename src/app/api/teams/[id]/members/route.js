import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// POST /api/teams/[id]/members — Add members to team (admin only)
export async function POST(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const db = forOrg(user.organizationId)
    const { id } = await params
    const { userIds } = await req.json()

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ error: 'userIds array is required' }, { status: 400 })
    }

    // Verify team exists
    const team = await db.team.findUnique({ where: { id } })
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Validate all users exist and have valid roles
    const users = await db.user.findMany({
      where: { id: { in: userIds }, isDeleted: false },
      select: { id: true, name: true, role: true, teamId: true },
    })

    if (users.length !== userIds.length) {
      return NextResponse.json({ error: 'One or more users not found' }, { status: 400 })
    }

    const invalidRole = users.find(u => !['team_leader', 'team_member'].includes(u.role))
    if (invalidRole) {
      return NextResponse.json({ error: `${invalidRole.name} has role "${invalidRole.role}" — only team leaders and members can be added` }, { status: 400 })
    }

    const alreadyInTeam = users.find(u => u.teamId && u.teamId !== id)
    if (alreadyInTeam) {
      return NextResponse.json({ error: `${alreadyInTeam.name} already belongs to another team` }, { status: 409 })
    }

    // Add members
    await db.user.updateMany({
      where: { id: { in: userIds } },
      data: { teamId: id },
    })

    return NextResponse.json({ message: `${userIds.length} member(s) added` })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/teams/[id]/members — Remove members from team (admin only)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const db = forOrg(user.organizationId)
    const { id } = await params
    const { userIds } = await req.json()

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ error: 'userIds array is required' }, { status: 400 })
    }

    const team = await db.team.findUnique({ where: { id } })
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Prevent removing the team leader
    if (userIds.includes(team.leaderId)) {
      return NextResponse.json({ error: 'Cannot remove the team leader. Change the leader first.' }, { status: 400 })
    }

    await db.user.updateMany({
      where: { id: { in: userIds }, teamId: id },
      data: { teamId: null },
    })

    return NextResponse.json({ message: `${userIds.length} member(s) removed` })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
