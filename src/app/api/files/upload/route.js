import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import cloudinary from '@/lib/cloudinary'
import { createNotification } from '@/lib/notifications'

// POST /api/files/upload — Upload file to a task (BDM, Team Leader, Team Member)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['bdm', 'team_leader', 'team_member'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await req.formData()
    const file = formData.get('file')
    const taskId = formData.get('taskId')

    if (!file || !taskId) {
      return NextResponse.json({ error: 'file and taskId are required' }, { status: 400 })
    }

    // Verify task exists
    const task = await prisma.task.findUnique({ where: { id: taskId } })
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Access check — user must be related to the task
    const hasAccess =
      (user.role === 'bdm' && task.assignedById === user.id) ||
      (user.role === 'team_leader' && task.teamLeaderId === user.id) ||
      (user.role === 'team_member' && task.teamLeaderId === user.id)

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Convert file to buffer and upload to Cloudinary
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const originalName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `bizotic/tasks/${taskId}`,
          resource_type: 'auto',
          public_id: `${Date.now()}_${originalName.replace(/\.[^.]+$/, '')}`,
        },
        (error, result) => {
          if (error) reject(error)
          else resolve(result)
        }
      )
      stream.end(buffer)
    })

    // Save record in DB
    const savedFile = await prisma.file.create({
      data: {
        taskId,
        filePath: result.secure_url,
        fileName: originalName,
        cloudinaryUrl: result.secure_url,
        cloudinaryId: result.public_id,
        uploadedBy: user.id,
      },
      include: {
        uploader: { select: { id: true, name: true } },
      },
    })

    // Log activity
    await prisma.activity.create({
      data: {
        taskId,
        userId: user.id,
        action: 'FILE_UPLOADED',
        details: `File uploaded: ${originalName}`,
      },
    })

    // Notify relevant users about file upload
    const notifyUsers = [task.assignedById, task.teamLeaderId].filter(id => id !== user.id)
    for (const userId of notifyUsers) {
      createNotification({
        userId,
        type: 'FILE_UPLOADED',
        title: 'New File Uploaded',
        message: `${user.name} uploaded "${originalName}" to a task`,
        link: user.role === 'bdm' ? '/bdm/tasks' : '/leader/tasks',
      })
    }

    return NextResponse.json({ file: savedFile }, { status: 201 })
  } catch (err) {
    console.error('File upload error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
