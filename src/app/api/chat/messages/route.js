import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { createNotification } from '@/lib/notifications'

const SENDER_SELECT = { id: true, name: true, profilePicture: true, role: true }

// GET /api/chat/messages — List messages (polling-friendly)
// ?after=<id>  — only messages newer than this ID (for polling)
// ?before=<id> — messages older than this ID (for loading history)
// ?limit=50
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const afterId = searchParams.get('after')
    const beforeId = searchParams.get('before')
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100)

    const where = {}

    if (afterId) {
      const afterMsg = await prisma.chatMessage.findUnique({ where: { id: afterId }, select: { createdAt: true } })
      if (afterMsg) {
        where.createdAt = { gt: afterMsg.createdAt }
      }
    } else if (beforeId) {
      const beforeMsg = await prisma.chatMessage.findUnique({ where: { id: beforeId }, select: { createdAt: true } })
      if (beforeMsg) {
        where.createdAt = { lt: beforeMsg.createdAt }
      }
    }

    const messages = await prisma.chatMessage.findMany({
      where,
      include: {
        sender: { select: SENDER_SELECT },
        seenBy: { include: { user: { select: { id: true, name: true, profilePicture: true } } } },
      },
      orderBy: { createdAt: afterId ? 'asc' : 'desc' },
      take: limit,
    })

    // Always return in chronological order
    if (!afterId) messages.reverse()

    return NextResponse.json({ messages })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/chat/messages — Send a text message
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { content } = await req.json()

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
    }

    if (content.length > 2000) {
      return NextResponse.json({ error: 'Message too long (max 2000 chars)' }, { status: 400 })
    }

    const message = await prisma.chatMessage.create({
      data: { senderId: user.id, content: content.trim() },
      include: {
        sender: { select: SENDER_SELECT },
        seenBy: { include: { user: { select: { id: true, name: true, profilePicture: true } } } },
      },
    })

    // Notify all other active users
    notifyOtherUsers(user, content.trim())

    return NextResponse.json({ message }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

async function notifyOtherUsers(sender, text) {
  try {
    const users = await prisma.user.findMany({
      where: { id: { not: sender.id }, isDeleted: false, isActive: true },
      select: { id: true },
    })
    const preview = text ? (text.length > 60 ? text.slice(0, 60) + '...' : text) : 'Sent an attachment'
    const rolePrefix = { admin: '/admin', bdm: '/bdm', team_leader: '/leader', team_member: '/member' }
    for (const u of users) {
      createNotification({
        userId: u.id,
        type: 'CHAT_MESSAGE',
        title: `${sender.name} in Company Chat`,
        message: preview,
        link: `${rolePrefix[sender.role] || '/admin'}/chat`,
      })
    }
  } catch { /* ignore */ }
}
