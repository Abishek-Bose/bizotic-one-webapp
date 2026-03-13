import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import cloudinary from '@/lib/cloudinary'

// GET /api/files/[taskId] — List files for a task
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { taskId } = await params

    // Verify task exists
    const task = await prisma.task.findUnique({ where: { id: taskId } })
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Access check
    const hasAccess =
      user.role === 'admin' ||
      (user.role === 'bdm' && task.assignedById === user.id) ||
      (user.role === 'team_leader' && task.teamLeaderId === user.id) ||
      (user.role === 'team_member' && task.teamLeaderId === user.id)

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const files = await prisma.file.findMany({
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

    const { taskId } = await params
    const { searchParams } = new URL(req.url)
    const fileId = searchParams.get('fileId')

    if (!fileId) {
      return NextResponse.json({ error: 'fileId is required' }, { status: 400 })
    }

    // Get the file record
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: { task: true },
    })

    if (!file || file.taskId !== taskId) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    // Access check — only uploader, BDM who assigned, or admin can delete
    const task = file.task
    const hasAccess =
      user.role === 'admin' ||
      file.uploadedBy === user.id ||
      (user.role === 'bdm' && task.assignedById === user.id)

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Delete from Cloudinary if it has a cloudinaryId
    if (file.cloudinaryId) {
      try {
        await cloudinary.uploader.destroy(file.cloudinaryId, { resource_type: 'raw' })
      } catch {
        // Continue even if Cloudinary delete fails
        console.error('Failed to delete from Cloudinary:', file.cloudinaryId)
      }
    }

    // Delete from DB
    await prisma.file.delete({ where: { id: fileId } })

    // Log activity
    await prisma.activity.create({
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
