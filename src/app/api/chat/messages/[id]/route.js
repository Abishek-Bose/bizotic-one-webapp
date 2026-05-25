import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { deleteFromS3 } from '@/lib/s3'

const DELETE_WINDOW_MS = 10 * 60 * 1000 // 10 minutes

// DELETE /api/chat/messages/[id] — Delete a message (within 10 min, sender or admin)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const message = await db.chatMessage.findUnique({ where: { id } })
    if (!message) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }

    // Only admin or the sender can delete
    if (!isAdmin(user) && message.senderId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Enforce 10-minute delete window
    const age = Date.now() - new Date(message.createdAt).getTime()
    if (age > DELETE_WINDOW_MS) {
      return NextResponse.json(
        { error: 'Cannot delete messages older than 10 minutes' },
        { status: 400 }
      )
    }

    // Delete file from S3 if exists
    if (message.fileKey) {
      try { await deleteFromS3(message.fileKey) } catch { /* ignore */ }
    }

    await db.chatMessage.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
