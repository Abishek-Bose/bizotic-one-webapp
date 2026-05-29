import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// DELETE /api/auth/passkey/[id] — remove a registered passkey. Scoped to
// the caller's own credentials; deleting someone else's id returns 404
// rather than 403 to avoid leaking existence.
export async function DELETE(_req, { params }) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { id } = await params
  const cred = await prisma.userWebauthnCredential.findUnique({
    where: { id },
    select: { id: true, userId: true },
  })
  if (!cred || cred.userId !== user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.userWebauthnCredential.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
