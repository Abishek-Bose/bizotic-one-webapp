import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/profile-requests/my — Get own profile requests
export async function GET() {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const requests = await prisma.profileRequest.findMany({
      where: { userId: decoded.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
    })

    return NextResponse.json({ requests })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/profile-requests/my — Cancel own pending request
export async function DELETE() {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const pending = await prisma.profileRequest.findFirst({
      where: { userId: decoded.id, status: 'PENDING' }
    })

    if (!pending) {
      return NextResponse.json({ error: 'No pending request found' }, { status: 404 })
    }

    await prisma.profileRequest.delete({ where: { id: pending.id } })
    return NextResponse.json({ message: 'Request cancelled' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
