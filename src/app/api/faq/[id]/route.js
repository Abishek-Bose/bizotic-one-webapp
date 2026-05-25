import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// PUT /api/faq/:id — Update FAQ
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()
    const { question, answer, category, status } = body

    const faq = await db.faq.update({
      where: { id },
      data: {
        ...(question && { question }),
        ...(answer && { answer }),
        ...(category && { category }),
        ...(status && { status }),
      },
    })

    return NextResponse.json({ faq })
  } catch (err) {
    console.error('FAQ PUT error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/faq/:id — Delete FAQ
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    await db.faq.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('FAQ DELETE error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
