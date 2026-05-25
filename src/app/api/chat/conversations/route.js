import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/chat/conversations
// Returns: {
//   users: [{ id, name, profilePicture, role }],  // all active users for "Start DM" picker
//   threads: [{
//     user: { id, name, profilePicture, role },
//     lastMessage: { id, content, fileName, fileType, createdAt, senderId } | null,
//     unread: number,
//   }],
// }
export async function GET() {
  try {
    const me = await getAuthUser()
    if (!me) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(me.organizationId)

    // All DM messages involving the current user (small N per user, so fetch and group)
    const dmMessages = await db.chatMessage.findMany({
      where: {
        recipientId: { not: null },
        OR: [{ senderId: me.id }, { recipientId: me.id }],
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        senderId: true,
        recipientId: true,
        content: true,
        fileName: true,
        fileType: true,
        createdAt: true,
      },
    })

    // Group by the "other user" id
    const threadsMap = new Map() // otherUserId -> { lastMessage, messageIds: [] }
    for (const m of dmMessages) {
      const otherId = m.senderId === me.id ? m.recipientId : m.senderId
      if (!threadsMap.has(otherId)) {
        threadsMap.set(otherId, { lastMessage: m, messageIds: [m.id] })
      } else {
        threadsMap.get(otherId).messageIds.push(m.id)
      }
    }

    // Compute unread per thread (messages sent TO me that I haven't marked seen)
    const otherIds = [...threadsMap.keys()]
    const unreadCounts = new Map()
    if (otherIds.length > 0) {
      const incomingUnread = await db.chatMessage.findMany({
        where: {
          recipientId: me.id,
          senderId: { in: otherIds },
          seenBy: { none: { userId: me.id } },
        },
        select: { senderId: true },
      })
      for (const m of incomingUnread) {
        unreadCounts.set(m.senderId, (unreadCounts.get(m.senderId) || 0) + 1)
      }
    }

    // Fetch user info for each thread participant
    const userMap = new Map()
    if (otherIds.length > 0) {
      const users = await db.user.findMany({
        where: { id: { in: otherIds } },
        select: { id: true, name: true, profilePicture: true, role: true },
      })
      for (const u of users) userMap.set(u.id, u)
    }

    const threads = otherIds.map(id => ({
      user: userMap.get(id) || { id, name: 'Unknown', profilePicture: null, role: null },
      lastMessage: threadsMap.get(id).lastMessage,
      unread: unreadCounts.get(id) || 0,
    }))

    // All active users for the "Start new chat" picker (exclude me and deleted/inactive)
    const allUsers = await db.user.findMany({
      where: { id: { not: me.id }, isDeleted: false, isActive: true },
      select: { id: true, name: true, profilePicture: true, role: true },
      orderBy: { name: 'asc' },
    })

    return NextResponse.json({ users: allUsers, threads })
  } catch (err) {
    console.error('GET /api/chat/conversations failed:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
