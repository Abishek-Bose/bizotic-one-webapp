import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { uploadToS3, getPublicUrl } from '@/lib/s3'

// POST /api/invoices/upload-asset â€” Upload logo or signature image
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await req.formData()
    const file = formData.get('file')
    const assetType = formData.get('type') // "logo" or "signature"

    if (!file) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 })
    }

    if (!['logo', 'signature', 'qr'].includes(assetType)) {
      return NextResponse.json({ error: 'type must be "logo", "signature", or "qr"' }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Only PNG, JPEG, and WebP images are allowed' }, { status: 400 })
    }

    // Max 2MB
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: 'File must be under 2MB' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const ext = file.name.split('.').pop()
    const key = `invoices/${assetType}s/${Date.now()}_${user.id}.${ext}`

    await uploadToS3(buffer, key, file.type)
    const url = getPublicUrl(key)

    return NextResponse.json({ url }, { status: 201 })
  } catch (err) {
    console.error('Asset upload error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
