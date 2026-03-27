'use client'

import { useState, useEffect } from 'react'
import { User, Mail, Shield, Calendar, KeyRound, Phone, Hash, Clock, X, Upload, Eye, Briefcase } from 'lucide-react'
import { SkeletonCard } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import ImageCropper from '@/components/ImageCropper'

const ROLE_LABELS = {
  admin: 'Admin',
  bdm: 'BDM',
  team_leader: 'Team Leader',
  team_member: 'Team Member',
}

export default function ProfilePage() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pendingRequest, setPendingRequest] = useState(null)
  const [requestHistory, setRequestHistory] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [uploadingPicture, setUploadingPicture] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [cropSrc, setCropSrc] = useState(null)
  const toast = useToast()

  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    fetchProfile()
  }, [])

  async function fetchProfile() {
    const res = await fetch('/api/auth/me')
    const data = await res.json()
    setUser(data.user)
    setPendingRequest(data.pendingRequest || null)
    setForm({
      name: data.user?.name || '',
      email: data.user?.email || '',
      phone: data.user?.phone || '',
    })
    setLoading(false)
  }

  async function fetchRequestHistory() {
    const res = await fetch('/api/profile-requests/my')
    const data = await res.json()
    setRequestHistory(data.requests || [])
    setShowHistory(true)
  }

  async function handleProfileUpdate(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone }),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error)
    } else if (data.user) {
      setUser(data.user)
      window.dispatchEvent(new Event('profile-updated'))
      toast.success('Profile updated')
    } else if (data.request) {
      setPendingRequest(data.request)
      toast.success('Profile change request submitted for admin approval')
    }
    setSaving(false)
  }

  async function handlePasswordChange(e) {
    e.preventDefault()
    setPasswordError('')

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }

    setSaving(true)

    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        email: form.email,
        phone: form.phone,
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }),
    })

    const data = await res.json()
    if (!res.ok) {
      setPasswordError(data.error)
    } else {
      toast.success('Password changed successfully')
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setShowPassword(false)
    }
    setSaving(false)
  }

  function handleFileSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPEG, PNG, WebP, and GIF images are allowed')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('File size must be less than 2MB')
      return
    }

    // Read file and open cropper
    const reader = new FileReader()
    reader.onload = () => setCropSrc(reader.result)
    reader.readAsDataURL(file)
  }

  async function handleCroppedUpload(blob) {
    setCropSrc(null)
    setUploadingPicture(true)

    const formData = new FormData()
    formData.append('file', blob, 'profile.jpg')

    const res = await fetch('/api/auth/profile-picture', { method: 'POST', body: formData })
    const data = await res.json()

    if (!res.ok) {
      toast.error(data.error || 'Upload failed')
    } else if (data.user) {
      setUser(data.user)
      window.dispatchEvent(new Event('profile-updated'))
      toast.success('Profile picture updated')
    } else if (data.request) {
      setPendingRequest(data.request)
      toast.success(data.message || 'Profile picture submitted for approval')
    }
    setUploadingPicture(false)
  }

  async function handleCancelRequest() {
    setCancelling(true)
    const res = await fetch('/api/profile-requests/my', { method: 'DELETE' })
    if (res.ok) {
      setPendingRequest(null)
      toast.success('Request cancelled')
    } else {
      const data = await res.json()
      toast.error(data.error || 'Failed to cancel')
    }
    setCancelling(false)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-28 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">My Profile</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Info Card */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex flex-col items-center text-center">
            {/* Profile Picture */}
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user.name}
                className="h-20 w-20 rounded-full object-cover border-2 border-zinc-200 dark:border-zinc-700"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-zinc-900 dark:bg-zinc-100 text-2xl font-bold text-white dark:text-zinc-900">
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
            )}

            {/* Upload & Preview Buttons */}
            <div className="mt-3 flex items-center gap-2">
              <label
                className={`flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer ${uploadingPicture ? 'opacity-50 pointer-events-none' : ''}`}
                title="Upload profile picture (max 2MB)"
              >
                <Upload size={14} />
                {uploadingPicture ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileSelect}
                  disabled={uploadingPicture}
                  className="hidden"
                />
              </label>

              {user?.profilePicture && (
                <button
                  onClick={() => setPreviewOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  title="Preview profile picture"
                >
                  <Eye size={14} />
                  Preview
                </button>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">
              {isAdmin ? 'Max 2MB' : 'Max 2MB · Requires approval'}
            </p>

            {/* Preview Modal */}
            {previewOpen && user?.profilePicture && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                onClick={() => setPreviewOpen(false)}
              >
                <div
                  className="relative rounded-2xl bg-white dark:bg-zinc-900 p-2 shadow-2xl"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    onClick={() => setPreviewOpen(false)}
                    className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-bold hover:bg-zinc-700 dark:hover:bg-zinc-300 transition-colors"
                  >
                    <X size={14} />
                  </button>
                  <img
                    src={user.profilePicture}
                    alt={user.name}
                    className="max-w-[300px] max-h-[300px] rounded-xl object-contain"
                  />
                  <p className="mt-2 text-center text-xs text-zinc-500 dark:text-zinc-400">{user.name}</p>
                </div>
              </div>
            )}
            {/* Crop Modal */}
            {cropSrc && (
              <ImageCropper
                imageSrc={cropSrc}
                onCropDone={handleCroppedUpload}
                onCancel={() => setCropSrc(null)}
              />
            )}
            <h2 className="mt-4 text-lg font-bold text-zinc-900 dark:text-zinc-100">{user?.name}</h2>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {ROLE_LABELS[user?.role] || user?.role}
              </span>
              {user?.designation && (
                <span className="rounded-full bg-blue-50 dark:bg-blue-950 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-300">
                  {user.designation}
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <Mail size={15} className="text-zinc-400 dark:text-zinc-500" />
              <span className="text-zinc-600 dark:text-zinc-400">{user?.email}</span>
            </div>
            {user?.phone && (
              <div className="flex items-center gap-3 text-sm">
                <Phone size={15} className="text-zinc-400 dark:text-zinc-500" />
                <span className="text-zinc-600 dark:text-zinc-400">{user.phone}</span>
              </div>
            )}
            {user?.employeeId && (
              <div className="flex items-center gap-3 text-sm">
                <Hash size={15} className="text-zinc-400 dark:text-zinc-500" />
                <span className="text-zinc-600 dark:text-zinc-400">EMP-{user.employeeId}</span>
              </div>
            )}
            <div className="flex items-center gap-3 text-sm">
              <Shield size={15} className="text-zinc-400 dark:text-zinc-500" />
              <span className="text-zinc-600 dark:text-zinc-400">{ROLE_LABELS[user?.role]}</span>
            </div>
            {user?.designation && (
              <div className="flex items-center gap-3 text-sm">
                <Briefcase size={15} className="text-zinc-400 dark:text-zinc-500" />
                <span className="text-zinc-600 dark:text-zinc-400">{user.designation}</span>
              </div>
            )}
            <div className="flex items-center gap-3 text-sm">
              <Calendar size={15} className="text-zinc-400 dark:text-zinc-500" />
              <span className="text-zinc-600 dark:text-zinc-400">Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</span>
            </div>
          </div>
        </div>

        {/* Edit Profile Form */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 lg:col-span-2">
          <h3 className="mb-4 text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <User size={16} />
            Edit Profile
            {!isAdmin && (
              <span className="ml-auto text-xs font-normal text-zinc-400 dark:text-zinc-500">Changes require admin approval</span>
            )}
          </h3>

          {/* Pending Request Banner */}
          {pendingRequest && (
            <div className="mb-4 rounded-lg border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950 px-4 py-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300 flex items-center gap-1.5">
                    <Clock size={14} />
                    Pending Profile Change Request
                  </p>
                  <p className="mt-1 text-xs text-yellow-700 dark:text-yellow-400">
                    Submitted on {new Date(pendingRequest.createdAt).toLocaleDateString()}
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-yellow-700 dark:text-yellow-400">
                    {pendingRequest.requestedName && <p>Name: <span className="font-medium">{pendingRequest.requestedName}</span></p>}
                    {pendingRequest.requestedEmail && <p>Email: <span className="font-medium">{pendingRequest.requestedEmail}</span></p>}
                    {pendingRequest.requestedPhone !== null && pendingRequest.requestedPhone !== undefined && (
                      <p>Phone: <span className="font-medium">{pendingRequest.requestedPhone || '(remove)'}</span></p>
                    )}
                    {pendingRequest.requestedProfilePicture && (
                      <div className="mt-1 flex items-center gap-2">
                        <span>Profile Picture:</span>
                        <img src={pendingRequest.requestedProfilePicture} alt="Requested" className="h-8 w-8 rounded-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={handleCancelRequest}
                  disabled={cancelling}
                  className="flex items-center gap-1 rounded-lg border border-yellow-300 dark:border-yellow-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-yellow-800 dark:text-yellow-300 hover:bg-yellow-100 dark:hover:bg-yellow-900 disabled:opacity-50"
                >
                  <X size={12} />
                  {cancelling ? 'Cancelling...' : 'Cancel'}
                </button>
              </div>
            </div>
          )}

          {error && <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}

          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">Full Name</label>
              <input
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                disabled={!!pendingRequest}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400 disabled:bg-zinc-50 dark:disabled:bg-zinc-800/50 disabled:text-zinc-400 dark:disabled:text-zinc-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                disabled={!!pendingRequest}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400 disabled:bg-zinc-50 dark:disabled:bg-zinc-800/50 disabled:text-zinc-400 dark:disabled:text-zinc-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. +91 9876543210"
                disabled={!!pendingRequest}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 outline-none focus:border-zinc-900 dark:focus:border-zinc-400 disabled:bg-zinc-50 dark:disabled:bg-zinc-800/50 disabled:text-zinc-400 dark:disabled:text-zinc-500"
              />
            </div>
            {user?.employeeId && (
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">Employee ID</label>
                <input
                  value={`EMP-${user.employeeId}`}
                  disabled
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 px-3 py-2 text-sm text-zinc-400 dark:text-zinc-500"
                />
                <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">Employee ID can only be changed by admin</p>
              </div>
            )}
            {!pendingRequest && (
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50"
              >
                {saving ? 'Saving...' : isAdmin ? 'Save Changes' : 'Submit for Approval'}
              </button>
            )}
          </form>

          {/* Request History (non-admin) */}
          {!isAdmin && (
            <div className="mt-4">
              <button
                onClick={() => showHistory ? setShowHistory(false) : fetchRequestHistory()}
                className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                {showHistory ? 'Hide Request History' : 'View Request History'}
              </button>

              {showHistory && requestHistory.length > 0 && (
                <div className="mt-3 space-y-2">
                  {requestHistory.map(r => (
                    <div key={r.id} className={`rounded-lg border px-3 py-2 text-xs ${
                      r.status === 'APPROVED' ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950' :
                      r.status === 'REJECTED' ? 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950' :
                      'border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className={`font-medium ${
                          r.status === 'APPROVED' ? 'text-green-700 dark:text-green-400' :
                          r.status === 'REJECTED' ? 'text-red-700 dark:text-red-400' :
                          'text-yellow-700 dark:text-yellow-400'
                        }`}>{r.status}</span>
                        <span className="text-zinc-500 dark:text-zinc-400">{new Date(r.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="mt-1 text-zinc-600 dark:text-zinc-400">
                        {r.requestedName && <span>Name: {r.requestedName} </span>}
                        {r.requestedEmail && <span>Email: {r.requestedEmail} </span>}
                        {r.requestedPhone !== null && r.requestedPhone !== undefined && <span>Phone: {r.requestedPhone || '(remove)'} </span>}
                        {r.requestedProfilePicture && <span className="inline-flex items-center gap-1">Picture: <img src={r.requestedProfilePicture} alt="" className="h-4 w-4 rounded-full object-cover inline" /></span>}
                      </div>
                      {r.rejectionNote && (
                        <p className="mt-1 text-red-600 dark:text-red-400">Reason: {r.rejectionNote}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {showHistory && requestHistory.length === 0 && (
                <p className="mt-2 text-xs text-zinc-400 dark:text-zinc-500">No previous requests</p>
              )}
            </div>
          )}

          {/* Change Password Section */}
          <div className="mt-6 border-t border-zinc-200 dark:border-zinc-800 pt-6">
            <button
              onClick={() => setShowPassword(!showPassword)}
              className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              <KeyRound size={16} />
              {showPassword ? 'Cancel Password Change' : 'Change Password'}
            </button>

            {showPassword && (
              <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
                {passwordError && <p className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{passwordError}</p>}
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">Current Password</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.currentPassword}
                    onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.newPassword}
                    onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.confirmPassword}
                    onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50"
                >
                  {saving ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
