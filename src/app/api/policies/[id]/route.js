import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { deleteFromS3 } from '@/lib/s3'

// DELETE /api/policies/[id] — remove a policy (admin only)
export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const policy = await db.policy.findUnique({ where: { id } })
    if (!policy) {
      return NextResponse.json({ error: 'Policy not found' }, { status: 404 })
    }

    // Best-effort S3 cleanup; don't block delete if it fails (orphan blob).
    try {
      await deleteFromS3(policy.fileKey)
    } catch (s3Err) {
      console.error('Policy S3 delete failed (continuing):', s3Err)
    }

    await db.policy.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/policies/[id] failed:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
