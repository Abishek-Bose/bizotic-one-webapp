import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/teams/[id] — Get team details with members
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { id } = await params

    const team = await prisma.team.findUnique({
      where: { id },
      include: {
        leader: { select: { id: true, name: true, email: true, profilePicture: true, role: true } },
        members: {
          where: { isDeleted: false },
          select: {
            id: true, name: true, email: true, role: true,
            phone: true, employeeId: true, profilePicture: true, isActive: true,
          },
          orderBy: { name: 'asc' },
        },
      },
    })

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Access check
    const hasAccess =
      isAdmin(user) ||
      team.leaderId === user.id ||
      team.members.some(m => m.id === user.id)

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json({ team })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/teams/[id] — Update team (admin only)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const { name, description, leaderId } = await req.json()

    const existing = await prisma.team.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Check name uniqueness if changed
    if (name && name !== existing.name) {
      const nameTaken = await prisma.team.findUnique({ where: { name } })
      if (nameTaken) {
        return NextResponse.json({ error: 'Team name already exists' }, { status: 409 })
      }
    }

    // Validate new leader if changed
    if (leaderId && leaderId !== existing.leaderId) {
      const leader = await prisma.user.findUnique({ where: { id: leaderId } })
      if (!leader || leader.role !== 'team_leader') {
        return NextResponse.json({ error: 'Leader must be a user with team_leader role' }, { status: 400 })
      }
    }

    const team = await prisma.$transaction(async (tx) => {
      // If leader changed, update old leader's teamId and new leader's teamId
      if (leaderId && leaderId !== existing.leaderId) {
        await tx.user.update({
          where: { id: existing.leaderId },
          data: { teamId: null },
        })
        await tx.user.update({
          where: { id: leaderId },
          data: { teamId: id },
        })
      }

      return tx.team.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description !== undefined && { description: description || null }),
          ...(leaderId && { leaderId }),
        },
        include: {
          leader: { select: { id: true, name: true, email: true } },
          _count: { select: { members: true } },
        },
      })
    })

    return NextResponse.json({ team })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/teams/[id] — Delete team (admin only)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params

    const existing = await prisma.team.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    await prisma.$transaction(async (tx) => {
      // Remove all members from team
      await tx.user.updateMany({
        where: { teamId: id },
        data: { teamId: null },
      })
      // Delete team
      await tx.team.delete({ where: { id } })
    })

    return NextResponse.json({ message: 'Team deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
