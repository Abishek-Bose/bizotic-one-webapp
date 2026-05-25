import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { uploadToS3, getPublicUrl } from '@/lib/s3'
import { createNotification } from '@/lib/notifications'
import { tasksLink } from '@/lib/notificationLinks'

// 25MB cap — keeps the upload responsive on typical office connections.
// S3 itself supports much larger via multipart; bump this if/when we wire
// chunked uploads.
const MAX_FILE_BYTES = 25 * 1024 * 1024

// POST /api/files/upload — Upload a file attached to a task.
// Admin/sub-admin: always allowed. Other roles must be related to the task
// (creator, assignee).
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const formData = await req.formData()
    const file = formData.get('file')
    const taskId = formData.get('taskId')

    if (!file || !taskId) {
      return NextResponse.json({ error: 'file and taskId are required' }, { status: 400 })
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: `File "${file.name}" is larger than 25MB` },
        { status: 413 },
      )
    }

    // Verify task exists
    const task = await db.task.findUnique({ where: { id: taskId } })
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Access check — admin always has access; other roles need to be tied
    // to the task as creator or assignee.
    const hasAccess =
      isAdmin(user) ||
      task.assignedById === user.id ||
      task.teamLeaderId === user.id

    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Convert file to buffer and upload to S3
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const originalName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')

    const key = `tasks/${taskId}/${Date.now()}_${originalName}`
    await uploadToS3(buffer, key, file.type || 'application/octet-stream')

    // Save record in DB
    const savedFile = await db.file.create({
      data: {
        taskId,
        filePath: key,
        fileName: originalName,
        cloudinaryUrl: getPublicUrl(key),
        cloudinaryId: key,
        uploadedBy: user.id,
      },
      include: {
        uploader: { select: { id: true, name: true } },
      },
    })

    // Log activity
    await db.activity.create({
      data: {
        taskId,
        userId: user.id,
        action: 'FILE_UPLOADED',
        details: `File uploaded: ${originalName}`,
      },
    })

    // Notify relevant users about file upload. Use role-aware link so the
    // notification lands on the recipient's tasks page, not the uploader's.
    const recipients = await db.user.findMany({
      where: { id: { in: [task.assignedById, task.teamLeaderId].filter(id => id !== user.id) } },
      select: { id: true, role: true },
    })
    for (const r of recipients) {
      createNotification({
        userId: r.id,
        type: 'FILE_UPLOADED',
        title: 'New File Uploaded',
        message: `${user.name} uploaded "${originalName}" to a task`,
        link: tasksLink(r.role),
      })
    }

    return NextResponse.json({ file: savedFile }, { status: 201 })
  } catch (err) {
    console.error('File upload error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
