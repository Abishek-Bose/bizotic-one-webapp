import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { deleteFromS3 } from '@/lib/s3'

// GET /api/files/[taskId] — List files for a task
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const db = forOrg(user.organizationId)

    const { taskId } = await params

    // Verify task exists
    const task = await db.task.findUnique({ where: { id: taskId } })
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Access check
    const hasAccess =
      isAdmin(user) ||
      (user.role === 'bdm' && task.assignedById === user.id) ||
      (user.role === 'team_leader' && task.teamLeaderId === user.id) ||
      (user.role === 'team_member' && task.teamLeaderId === user.id)

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const files = await db.file.findMany({
      where: { taskId },
      include: {
        uploader: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ files })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/files/[taskId]?fileId=xxx — Delete a specific file
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const db = forOrg(user.organizationId)

    const { taskId } = await params
    const { searchParams } = new URL(req.url)
    const fileId = searchParams.get('fileId')

    if (!fileId) {
      return NextResponse.json({ error: 'fileId is required' }, { status: 400 })
    }

    // Get the file record
    const file = await db.file.findUnique({
      where: { id: fileId },
      include: { task: true },
    })

    if (!file || file.taskId !== taskId) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    // Access check — only uploader, BDM who assigned, or admin can delete
    const task = file.task
    const hasAccess =
      isAdmin(user) ||
      file.uploadedBy === user.id ||
      (user.role === 'bdm' && task.assignedById === user.id)

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Delete from S3 if it has a storage key
    if (file.cloudinaryId) {
      try {
        await deleteFromS3(file.cloudinaryId)
      } catch {
        console.error('Failed to delete from S3:', file.cloudinaryId)
      }
    }

    // Delete from DB
    await db.file.delete({ where: { id: fileId } })

    // Log activity
    await db.activity.create({
      data: {
        taskId,
        userId: user.id,
        action: 'FILE_UPLOADED',
        details: `File deleted: ${file.fileName || file.filePath}`,
      },
    })

    return NextResponse.json({ message: 'File deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
