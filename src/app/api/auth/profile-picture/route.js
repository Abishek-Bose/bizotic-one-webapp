import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { uploadToS3, getPublicUrl } from '@/lib/s3'
import sharp from 'sharp'
import { createNotification } from '@/lib/notifications'

// POST /api/auth/profile-picture — Upload profile picture
// Admin: direct update. Others: creates a profile request for admin approval.
export async function POST(req) {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(decoded.organizationId)

    const formData = await req.formData()
    const file = formData.get('file')

    if (!file) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Only JPEG, PNG, WebP, and GIF images are allowed' }, { status: 400 })
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 2MB' }, { status: 400 })
    }

    // Resize with sharp and upload to S3
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const resizedBuffer = await sharp(buffer)
      .resize(300, 300, { fit: 'cover' })
      .webp({ quality: 80 })
      .toBuffer()

    const key = `profile-pictures/user_${decoded.id}_${Date.now()}.webp`
    await uploadToS3(resizedBuffer, key, 'image/webp')
    const imageUrl = getPublicUrl(key)

    // Admin: direct update
    if (isAdmin(decoded)) {
      const user = await db.user.update({
        where: { id: decoded.id },
        data: { profilePicture: imageUrl },
        select: {
          id: true, name: true, email: true, phone: true, employeeId: true,
          role: true, profilePicture: true, isActive: true, createdAt: true,
        },
      })

      return NextResponse.json({ user, message: 'Profile picture updated' })
    }

    // Non-admin: check for existing pending request
    const existingRequest = await db.profileRequest.findFirst({
      where: { userId: decoded.id, status: 'PENDING' },
    })

    if (existingRequest) {
      // Update existing pending request with the new profile picture
      const updated = await db.profileRequest.update({
        where: { id: existingRequest.id },
        data: { requestedProfilePicture: imageUrl },
      })

      return NextResponse.json({
        message: 'Profile picture added to your pending change request',
        request: updated,
      })
    }

    // Create new profile request with just the picture
    const request = await db.profileRequest.create({
      data: {
        userId: decoded.id,
        requestedProfilePicture: imageUrl,
      },
    })

    // Notify admins
    const user = await db.user.findUnique({
      where: { id: decoded.id },
      select: { name: true },
    })

    const admins = await db.user.findMany({
      where: { role: { in: ['admin', 'sub-admin'] }, isActive: true, isDeleted: false },
      select: { id: true },
    })

    for (const admin of admins) {
      createNotification({
        userId: admin.id,
        type: 'PROFILE_REQUEST',
        title: 'Profile Picture Change Request',
        message: `${user.name} requested a profile picture change`,
        link: '/admin/profile-requests',
      })
    }

    return NextResponse.json({
      message: 'Profile picture change submitted for admin approval',
      request,
    })
  } catch (err) {
    console.error('Profile picture upload error:', err?.message || err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
