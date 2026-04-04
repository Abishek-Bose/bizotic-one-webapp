import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { uploadToS3, getPublicUrl } from '@/lib/s3'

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

    const formData = await req.formData()
    const file = formData.get('file')
    const content = formData.get('content') || ''

    if (!file) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 })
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

    const message = await prisma.chatMessage.create({
      data: {
        senderId: user.id,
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

    return NextResponse.json({ message }, { status: 201 })
  } catch (err) {
    console.error('Chat upload error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
