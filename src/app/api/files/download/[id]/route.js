import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { getSignedDownloadUrl } from '@/lib/s3'

// GET /api/files/download/[id] — Download a file (redirects to S3 signed URL)
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const db = forOrg(user.organizationId)

    const { id } = await params

    // Get file record
    const file = await db.file.findUnique({
      where: { id },
      include: { task: true },
    })

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    // Access check
    const task = file.task
    const hasAccess =
      isAdmin(user) ||
      (user.role === 'bdm' && task.assignedById === user.id) ||
      (user.role === 'team_leader' && task.teamLeaderId === user.id) ||
      (user.role === 'team_member' && task.teamLeaderId === user.id)

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Generate signed URL and redirect
    const key = file.cloudinaryId || file.filePath
    const signedUrl = await getSignedDownloadUrl(key, 3600)

    return NextResponse.redirect(signedUrl)
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
