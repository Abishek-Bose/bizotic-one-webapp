import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/profile-requests — List all profile requests (admin only)
export async function GET(req) {
  try {
    const decoded = await getAuthUser()
    if (!decoded || !isAdmin(decoded)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const where = {}
    if (status) where.status = status

    const [requests, total] = await Promise.all([
      prisma.profileRequest.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, role: true, employeeId: true, profilePicture: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.profileRequest.count({ where })
    ])

    return NextResponse.json({
      requests,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
