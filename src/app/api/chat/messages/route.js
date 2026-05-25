import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { createNotification } from '@/lib/notifications'

const SENDER_SELECT = { id: true, name: true, profilePicture: true, role: true }

function threadWhere(userId, withUserId) {
  if (withUserId) {
    // DM between the two users (either direction)
    return {
      OR: [
        { senderId: userId, recipientId: withUserId },
        { senderId: withUserId, recipientId: userId },
      ],
    }
  }
  // Company chat
  return { recipientId: null }
}

// GET /api/chat/messages
// ?with=<userId>   — DM thread with that user (optional; defaults to company chat)
// ?after=<id>      — only messages newer than this ID (for polling)
// ?before=<id>     — messages older than this ID (for loading history)
// ?limit=50
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const withUserId = searchParams.get('with') || null
    const afterId = searchParams.get('after')
    const beforeId = searchParams.get('before')
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100)

    const baseWhere = threadWhere(user.id, withUserId)
    const where = { AND: [baseWhere] }

    if (afterId) {
      const afterMsg = await db.chatMessage.findUnique({ where: { id: afterId }, select: { createdAt: true } })
      if (afterMsg) where.AND.push({ createdAt: { gt: afterMsg.createdAt } })
    } else if (beforeId) {
      const beforeMsg = await db.chatMessage.findUnique({ where: { id: beforeId }, select: { createdAt: true } })
      if (beforeMsg) where.AND.push({ createdAt: { lt: beforeMsg.createdAt } })
    }

    const messages = await db.chatMessage.findMany({
      where,
      include: {
        sender: { select: SENDER_SELECT },
        seenBy: { include: { user: { select: { id: true, name: true, profilePicture: true } } } },
      },
      orderBy: { createdAt: afterId ? 'asc' : 'desc' },
      take: limit,
    })

    if (!afterId) messages.reverse()

    return NextResponse.json({ messages })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/chat/messages — Send a text message (company chat or DM)
// Body: { content, recipientId? }
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const content = body.content
    const recipientId = body.recipientId || null

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
    }
    if (content.length > 2000) {
      return NextResponse.json({ error: 'Message too long (max 2000 chars)' }, { status: 400 })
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

    const message = await db.chatMessage.create({
      data: { senderId: user.id, recipientId, content: content.trim() },
      include: {
        sender: { select: SENDER_SELECT },
        seenBy: { include: { user: { select: { id: true, name: true, profilePicture: true } } } },
      },
    })

    if (recipientId) {
      notifyDirectRecipient(user, recipientId, content.trim())
    } else {
      notifyOtherUsers(user, content.trim())
    }

    return NextResponse.json({ message }, { status: 201 })
  } catch (err) {
    console.error('POST /api/chat/messages failed:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

function rolePath(role) {
  const map = { admin: '/admin', bdm: '/bdm', team_leader: '/leader', team_member: '/member' }
  return map[role] || '/admin'
}

async function notifyOtherUsers(sender, text) {
  try {
    const db = forOrg(sender.organizationId)
    const users = await db.user.findMany({
      where: { id: { not: sender.id }, isDeleted: false, isActive: true },
      select: { id: true },
    })
    const preview = text ? (text.length > 60 ? text.slice(0, 60) + '...' : text) : 'Sent an attachment'
    for (const u of users) {
      createNotification({
        userId: u.id,
        type: 'CHAT_MESSAGE',
        title: `${sender.name} in Company Chat`,
        message: preview,
        link: `${rolePath(sender.role)}/chat`,
      })
    }
  } catch { /* ignore */ }
}

async function notifyDirectRecipient(sender, recipientId, text) {
  try {
    const db = forOrg(sender.organizationId)
    const recipient = await db.user.findUnique({
      where: { id: recipientId },
      select: { role: true },
    })
    const preview = text ? (text.length > 60 ? text.slice(0, 60) + '...' : text) : 'Sent an attachment'
    createNotification({
      userId: recipientId,
      type: 'CHAT_DM',
      title: `${sender.name} sent you a message`,
      message: preview,
      // Link to the recipient's chat page with the sender pre-selected
      link: `${rolePath(recipient?.role)}/chat?with=${sender.id}`,
    })
  } catch { /* ignore */ }
}
