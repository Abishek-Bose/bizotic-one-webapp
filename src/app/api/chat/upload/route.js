import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { uploadToS3, getPublicUrl } from '@/lib/s3'
import { createNotification } from '@/lib/notifications'

const SENDER_SELECT = { id: true, name: true, profilePicture: true, role: true }

const ALLOWED_PREFIXES = ['image/', 'video/', 'audio/']
const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/csv',
  'application/zip', 'application/x-rar-compressed',
]

function isAllowedType(type) {
  if (ALLOWED_TYPES.includes(type)) return true
  return ALLOWED_PREFIXES.some(p => type.startsWith(p))
}

const MAX_SIZE = 10 * 1024 * 1024 // 10MB

// POST /api/chat/upload — Send a file message (with optional caption)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const formData = await req.formData()
    const file = formData.get('file')
    const content = formData.get('content') || ''
    const recipientId = formData.get('recipientId') || null

    if (!file) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 })
    }

    if (recipientId) {
      if (recipientId === user.id) {
        return NextResponse.json({ error: 'Cannot DM yourself' }, { status: 400 })
      }
      const recipient = await db.user.findUnique({
        where: { id: recipientId },
        select: { id: true, isDeleted: true, isActive: true },
      })
      if (!recipient || recipient.isDeleted || !recipient.isActive) {
        return NextResponse.json({ error: 'Invalid recipient' }, { status: 400 })
      }
    }

    if (!isAllowedType(file.type)) {
      return NextResponse.json({ error: 'File type not allowed' }, { status: 400 })
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File too large (max 10MB)' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const key = `chat/${Date.now()}_${sanitizedName}`

    await uploadToS3(buffer, key, file.type)
    const fileUrl = getPublicUrl(key)

    const message = await db.chatMessage.create({
      data: {
        senderId: user.id,
        recipientId,
        content: content.trim() || null,
        fileUrl,
        fileKey: key,
        fileName: file.name,
        fileType: file.type,
      },
      include: {
        sender: { select: SENDER_SELECT },
        seenBy: { include: { user: { select: { id: true, name: true, profilePicture: true } } } },
      },
    })

    try {
      const preview = content.trim()
        ? (content.trim().length > 50 ? content.trim().slice(0, 50) + '...' : content.trim())
        : `Shared ${file.type.startsWith('image/') ? 'a photo' : file.type.startsWith('video/') ? 'a video' : file.type.startsWith('audio/') ? 'an audio' : 'a file'}`
      const rolePrefix = { admin: '/admin', bdm: '/bdm', team_leader: '/leader', team_member: '/member' }
      if (recipientId) {
        const recipient = await db.user.findUnique({
          where: { id: recipientId },
          select: { role: true },
        })
        createNotification({
          userId: recipientId,
          type: 'CHAT_DM',
          title: `${user.name} sent you a message`,
          message: preview,
          link: `${rolePrefix[recipient?.role] || '/admin'}/chat?with=${user.id}`,
        })
      } else {
        const users = await db.user.findMany({
          where: { id: { not: user.id }, isDeleted: false, isActive: true },
          select: { id: true },
        })
        for (const u of users) {
          createNotification({
            userId: u.id,
            type: 'CHAT_MESSAGE',
            title: `${user.name} in Company Chat`,
            message: preview,
            link: `${rolePrefix[user.role] || '/admin'}/chat`,
          })
        }
      }
    } catch { /* ignore */ }

    return NextResponse.json({ message }, { status: 201 })
  } catch (err) {
    console.error('Chat upload error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
