'use client'

import { useState, useEffect, useId } from 'react'
import { User, Mail, Shield, Calendar, KeyRound, Phone, Hash, Clock, X, Upload, Eye, Briefcase, Camera } from 'lucide-react'
import { SkeletonCard } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import ImageCropper from '@/components/ImageCropper'
import { isAdmin as checkIsAdmin } from '@/lib/roles'
const ROLE_LABELS = {
  admin: 'Admin',
  'sub-admin': 'Sub-Admin',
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
  const [activeTab, setActiveTab] = useState('overview')
  const [uploadingPicture, setUploadingPicture] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [cropSrc, setCropSrc] = useState(null)
  const toast = useToast()
  const fieldId = useId()

  const isAdmin = checkIsAdmin(user)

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
        <div className="h-6 w-28 rounded bg-[var(--background)] animate-pulse" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cover banner + avatar overlay */}
      <div className="card overflow-hidden">
        <div
          className="relative h-32 sm:h-40"
          style={{
            background: 'linear-gradient(135deg, var(--primary) 0%, #3b82f6 50%, #6366f1 100%)',
          }}
        >
          <div className="absolute -bottom-10 left-6 z-10">
            <div className="relative">
              {user?.profilePicture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.profilePicture}
                  alt={user.name}
                  className="size-20 rounded-full object-cover border-4 border-[var(--card-bg)]"
                />
              ) : (
                <div className="flex size-20 items-center justify-center rounded-full bg-[var(--primary)] text-2xl font-bold text-white border-4 border-[var(--card-bg)]">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </div>
              )}
              <label className="absolute bottom-0 right-0 flex size-7 items-center justify-center rounded-full bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--gray-500)] hover:text-[var(--primary)] cursor-pointer transition-colors">
                <Camera size={13} />
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileSelect} disabled={uploadingPicture} className="hidden" />
              </label>
            </div>
          </div>
        </div>
        <div className="pt-12 pb-4 px-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold text-[var(--foreground)]">{user?.name}</h1>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="rounded-full bg-[var(--primary-light)] px-3 py-0.5 text-xs font-semibold text-[var(--primary)]">
                  {ROLE_LABELS[user?.role] || user?.role}
                </span>
                {user?.designation && (
                  <span className="rounded-full bg-blue-50 dark:bg-blue-950 px-3 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                    {user.designation}
                  </span>
                )}
                {user?.employeeId && (
                  <span className="text-xs text-[var(--gray-500)]">{user.employeeId}</span>
                )}
              </div>
            </div>
          </div>
        </div>
        {/* Tabs */}
        <div className="flex border-t border-[var(--card-border)] px-6">
          {['overview', 'settings'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors capitalize ${
                activeTab === tab
                  ? 'border-[var(--primary)] text-[var(--primary)]'
                  : 'border-transparent text-[var(--gray-500)] hover:text-[var(--foreground)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Info Card */}
        <div className="card p-6">
          <div className="flex flex-col items-center text-center">
            {/* Profile Picture */}
            {user?.profilePicture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.profilePicture}
                alt={user.name}
                className="size-20 rounded-full object-cover border-2 border-[var(--card-border)]"
              />
            ) : (
              <div className="flex size-20 items-center justify-center rounded-full bg-[var(--primary)] text-2xl font-bold text-white dark:text-[var(--foreground)]">
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
            )}

            {/* Upload & Preview Buttons */}
            <div className="mt-3 flex items-center gap-2">
              <label
                className={`flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] dark:border-[var(--card-border)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--background)] dark:hover:opacity-90 transition-colors cursor-pointer ${uploadingPicture ? 'opacity-50 pointer-events-none' : ''}`}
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
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] dark:border-[var(--card-border)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--background)] dark:hover:opacity-90 transition-colors"
                  title="Preview profile picture"
                >
                  <Eye size={14} />
                  Preview
                </button>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--gray-500)]">
              {isAdmin ? 'Max 2MB' : 'Max 2MB · Requires approval'}
            </p>

            {/* Preview Modal */}
            {previewOpen && user?.profilePicture && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                onClick={() => setPreviewOpen(false)}
              >
                <div
                  className="relative rounded-2xl bg-[var(--card-bg)] p-2 shadow-2xl"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    onClick={() => setPreviewOpen(false)}
                    className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-full bg-[var(--primary)] text-white dark:text-[var(--foreground)] text-sm font-bold hover:bg-zinc-700 dark:hover:bg-zinc-300 transition-colors"
                  >
                    <X size={14} />
                  </button>
                  <img
                    src={user.profilePicture}
                    alt={user.name}
                    className="max-w-[300px] max-h-[300px] rounded-xl object-contain"
                  />
                  <p className="mt-2 text-center text-xs text-[var(--gray-500)]">{user.name}</p>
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
            <h2 className="mt-4 text-lg font-bold text-[var(--foreground)]">{user?.name}</h2>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full bg-[var(--background)] px-3 py-1 text-xs font-medium text-[var(--gray-500)]">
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
              <Mail size={15} className="text-[var(--gray-500)]" />
              <span className="text-[var(--gray-500)]">{user?.email}</span>
            </div>
            {user?.phone && (
              <div className="flex items-center gap-3 text-sm">
                <Phone size={15} className="text-[var(--gray-500)]" />
                <span className="text-[var(--gray-500)]">{user.phone}</span>
              </div>
            )}
            {user?.employeeId && (
              <div className="flex items-center gap-3 text-sm">
                <Hash size={15} className="text-[var(--gray-500)]" />
                <span className="text-[var(--gray-500)]">EMP-{user.employeeId}</span>
              </div>
            )}
            <div className="flex items-center gap-3 text-sm">
              <Shield size={15} className="text-[var(--gray-500)]" />
              <span className="text-[var(--gray-500)]">{ROLE_LABELS[user?.role]}</span>
            </div>
            {user?.designation && (
              <div className="flex items-center gap-3 text-sm">
                <Briefcase size={15} className="text-[var(--gray-500)]" />
                <span className="text-[var(--gray-500)]">{user.designation}</span>
              </div>
            )}
            <div className="flex items-center gap-3 text-sm">
              <Calendar size={15} className="text-[var(--gray-500)]" />
              <span className="text-[var(--gray-500)]">Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</span>
            </div>
          </div>
        </div>

        {/* Edit Profile Form */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="mb-4 text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
            <User size={16} />
            Edit Profile
            {!isAdmin && (
              <span className="ml-auto text-xs font-normal text-[var(--gray-500)]">Changes require admin approval</span>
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
                        <img src={pendingRequest.requestedProfilePicture} alt="Requested" className="size-8 rounded-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={handleCancelRequest}
                  disabled={cancelling}
                  className="flex items-center gap-1 rounded-lg border border-yellow-300 dark:border-yellow-700 bg-[var(--card-bg)] px-2.5 py-1.5 text-xs font-medium text-yellow-800 dark:text-yellow-300 hover:bg-yellow-100 dark:hover:bg-yellow-900 disabled:opacity-50"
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
              <label htmlFor={`${fieldId}-name`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Full Name</label>
              <input
                id={`${fieldId}-name`}
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                disabled={!!pendingRequest}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)] disabled:bg-[var(--background)] dark:disabled:bg-[var(--card-bg)]/50 disabled:text-[var(--gray-500)] dark:disabled:text-[var(--gray-500)]"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-email`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Email</label>
              <input
                id={`${fieldId}-email`}
                type="email"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                disabled={!!pendingRequest}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)] disabled:bg-[var(--background)] dark:disabled:bg-[var(--card-bg)]/50 disabled:text-[var(--gray-500)] dark:disabled:text-[var(--gray-500)]"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-phone`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Phone Number</label>
              <input
                id={`${fieldId}-phone`}
                type="tel"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. +91 9876543210"
                disabled={!!pendingRequest}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)] disabled:bg-[var(--background)] dark:disabled:bg-[var(--card-bg)]/50 disabled:text-[var(--gray-500)] dark:disabled:text-[var(--gray-500)]"
              />
            </div>
            {user?.employeeId && (
              <div>
                <label htmlFor={`${fieldId}-employeeId`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Employee ID</label>
                <input
                  id={`${fieldId}-employeeId`}
                  value={`EMP-${user.employeeId}`}
                  readOnly
                  disabled
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)]/50 px-3 py-2 text-sm text-[var(--gray-500)]"
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Employee ID can only be changed by admin</p>
              </div>
            )}
            {!pendingRequest && (
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-50"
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
                className="text-xs font-medium text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"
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
                        <span className="text-[var(--gray-500)]">{new Date(r.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="mt-1 text-[var(--gray-500)]">
                        {r.requestedName && <span>Name: {r.requestedName} </span>}
                        {r.requestedEmail && <span>Email: {r.requestedEmail} </span>}
                        {r.requestedPhone !== null && r.requestedPhone !== undefined && <span>Phone: {r.requestedPhone || '(remove)'} </span>}
                        {r.requestedProfilePicture && <span className="inline-flex items-center gap-1">Picture: <img src={r.requestedProfilePicture} alt="" className="size-4 rounded-full object-cover inline" /></span>}
                      </div>
                      {r.rejectionNote && (
                        <p className="mt-1 text-red-600 dark:text-red-400">Reason: {r.rejectionNote}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {showHistory && requestHistory.length === 0 && (
                <p className="mt-2 text-xs text-[var(--gray-500)]">No previous requests</p>
              )}
            </div>
          )}

        </div>
      </div>
      )}

      {activeTab === 'settings' && (
      <div className="card p-6 max-w-xl">
        <h2 className="text-base font-bold text-[var(--foreground)] mb-4 flex items-center gap-2">
          <KeyRound size={18} /> Change Password
        </h2>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          {passwordError && <p className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{passwordError}</p>}
          <div>
            <label htmlFor={`${fieldId}-currentPassword`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Current Password</label>
            <input
              id={`${fieldId}-currentPassword`}
              type="password"
              required
              value={passwordForm.currentPassword}
              onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              className="form-input w-full"
            />
          </div>
          <div>
            <label htmlFor={`${fieldId}-newPassword`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">New Password</label>
            <input
              id={`${fieldId}-newPassword`}
              type="password"
              required
              minLength={6}
              value={passwordForm.newPassword}
              onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              className="form-input w-full"
            />
          </div>
          <div>
            <label htmlFor={`${fieldId}-confirmPassword`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Confirm New Password</label>
            <input
              id={`${fieldId}-confirmPassword`}
              type="password"
              required
              minLength={6}
              value={passwordForm.confirmPassword}
              onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              className="form-input w-full"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary disabled:opacity-50"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
      )}
    </div>
  )
}
