import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import cloudinary from '@/lib/cloudinary'
import { createNotification } from '@/lib/notifications'

// POST /api/auth/profile-picture — Upload profile picture
// Admin: direct update. Others: creates a profile request for admin approval.
export async function POST(req) {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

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

    // Upload to Cloudinary
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'bizotic/profile-pictures',
          resource_type: 'image',
          public_id: `user_${decoded.id}_${Date.now()}`,
          eager: [
            { width: 300, height: 300, crop: 'fill', gravity: 'face', quality: 'auto', fetch_format: 'auto' },
          ],
        },
        (error, result) => {
          if (error) reject(error)
          else resolve(result)
        }
      )
      stream.end(buffer)
    })

    // Use the eager-transformed URL if available, otherwise fallback to original
    const imageUrl = result.eager?.[0]?.secure_url || result.secure_url

    // Admin: direct update
    if (decoded.role === 'admin') {
      const user = await prisma.user.update({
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
    const existingRequest = await prisma.profileRequest.findFirst({
      where: { userId: decoded.id, status: 'PENDING' },
    })

    if (existingRequest) {
      // Update existing pending request with the new profile picture
      const updated = await prisma.profileRequest.update({
        where: { id: existingRequest.id },
        data: { requestedProfilePicture: imageUrl },
      })

      return NextResponse.json({
        message: 'Profile picture added to your pending change request',
        request: updated,
      })
    }

    // Create new profile request with just the picture
    const request = await prisma.profileRequest.create({
      data: {
        userId: decoded.id,
        requestedProfilePicture: imageUrl,
      },
    })

    // Notify admins
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { name: true },
    })

    const admins = await prisma.user.findMany({
      where: { role: 'admin', isActive: true, isDeleted: false },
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
    const message = err?.message?.includes('cloud_name')
      ? 'Cloudinary configuration error — check your CLOUDINARY_CLOUD_NAME'
      : err?.message || 'Server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
