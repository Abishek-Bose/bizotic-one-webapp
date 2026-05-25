import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { uploadToS3, getPublicUrl } from '@/lib/s3'

// GET /api/policies — list all policies (any authenticated user)
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const policies = await db.policy.findMany({
      orderBy: { createdAt: 'desc' },
      include: { uploader: { select: { id: true, name: true } } },
    })

    return NextResponse.json({ policies })
  } catch (err) {
    console.error('GET /api/policies failed:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/policies — upload a new policy PDF (admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const formData = await req.formData()
    const file = formData.get('file')
    const title = (formData.get('title') || '').toString().trim()
    const description = (formData.get('description') || '').toString().trim()

    if (!file) return NextResponse.json({ error: 'File is required' }, { status: 400 })
    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF files are allowed' }, { status: 400 })
    }
    // Max 10 MB
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File must be under 10MB' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const safeName = file.name.replace(/[^\w.\-]+/g, '_')
    const key = `policies/${Date.now()}_${user.id}_${safeName}`
    await uploadToS3(buffer, key, file.type)
    const fileUrl = getPublicUrl(key)

    const policy = await db.policy.create({
      data: {
        title,
        description: description || null,
        fileUrl,
        fileKey: key,
        fileName: file.name,
        fileSize: file.size,
        uploadedById: user.id,
      },
      include: { uploader: { select: { id: true, name: true } } },
    })

    return NextResponse.json({ policy }, { status: 201 })
  } catch (err) {
    console.error('POST /api/policies failed:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
