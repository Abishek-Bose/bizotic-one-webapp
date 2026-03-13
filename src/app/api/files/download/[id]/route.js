import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/files/download/[id] — Download a file (redirects to Cloudinary URL)
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { id } = await params

    // Get file record
    const file = await prisma.file.findUnique({
      where: { id },
      include: { task: true },
    })

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    // Access check
    const task = file.task
    const hasAccess =
      user.role === 'admin' ||
      (user.role === 'bdm' && task.assignedById === user.id) ||
      (user.role === 'team_leader' && task.teamLeaderId === user.id) ||
      (user.role === 'team_member' && task.teamLeaderId === user.id)

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Redirect to Cloudinary URL
    const downloadUrl = file.cloudinaryUrl || file.filePath

    return NextResponse.redirect(downloadUrl)
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
