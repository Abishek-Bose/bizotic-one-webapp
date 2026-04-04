import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { deleteFromS3 } from '@/lib/s3'

// DELETE /api/chat/messages/[id] — Delete a message (admin or sender)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { id } = await params

    const message = await prisma.chatMessage.findUnique({ where: { id } })
    if (!message) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }

    // Only admin or the sender can delete
    if (user.role !== 'admin' && message.senderId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Delete file from S3 if exists
    if (message.fileKey) {
      try { await deleteFromS3(message.fileKey) } catch { /* ignore */ }
    }

    await prisma.chatMessage.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
