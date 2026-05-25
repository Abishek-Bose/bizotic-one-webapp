'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, ShieldBan, ShieldCheck, Eye, EyeOff } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'

const ROLES = ['admin', 'sub-admin', 'bdm', 'team_leader', 'team_member']
const ROLE_LABELS = { admin: 'Admin', 'sub-admin': 'Sub-Admin', bdm: 'BDM', team_leader: 'Team Leader', team_member: 'Team Member' }

const DESIGNATIONS = {
  'Technical': ['Lead Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'Mobile Developer', 'DevOps Engineer', 'QA Engineer'],
  'Creative': ['UI/UX Designer', 'Graphic Designer', 'Video Editor', 'Content Writer'],
  'Marketing': ['Digital Marketer', 'SEO Specialist', 'Social Media Manager'],
  'Business': ['Sales Executive', 'HR Manager', 'Accountant', 'Business Analyst', 'Project Manager'],
  'Other': ['Intern', 'Trainee', 'Other'],
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'team_member', designation: '', teamId: '', phone: '' })
  const [error, setError] = useState('')
  const [errorUpgrade, setErrorUpgrade] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [teams, setTeams] = useState([])
  const toast = useToast()

  async function fetchTeams() {
    const res = await fetch('/api/teams?limit=100')
    const data = await res.json()
    setTeams(data.teams || [])
  }

  async function fetchUsers() {
    const params = new URLSearchParams()
    if (filter) params.set('role', filter)
    params.set('page', String(page))
    params.set('limit', '10')
    const res = await fetch(`/api/users?${params}`)
    const data = await res.json()
    setUsers(data.users || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  useEffect(() => { fetchUsers(); fetchTeams() }, [filter, page])
  useEffect(() => { setPage(1) }, [filter])

  function resetForm() {
    setForm({ name: '', email: '', password: '', role: 'team_member', designation: '', teamId: '', phone: '' })
    setEditingUser(null)
    setShowForm(false)
    setError('')
  }

  function handleEdit(user) {
    setForm({ name: user.name, email: user.email, password: '', role: user.role, designation: user.designation || '', teamId: user.teamId || '', phone: user.phone || '' })
    setEditingUser(user)
    setShowForm(true)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const body = { ...form }
    if (!body.password && editingUser) delete body.password

    const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users'
    const method = editingUser ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error)
      setErrorUpgrade(res.status === 402 || data.upgrade === true)
      return
    }
    setErrorUpgrade(false)

    toast.success(editingUser ? 'User updated successfully' : 'User created successfully')
    resetForm()
    fetchUsers()
  }

  async function handleToggleBlock(user) {
    const action = user.isActive ? 'Block' : 'Unblock'
    if (!confirm(`${action} ${user.name}?`)) return
    const res = await fetch(`/api/users/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !user.isActive }),
    })
    if (res.ok) {
      toast.success(`${user.name} ${user.isActive ? 'blocked' : 'unblocked'}`)
    } else {
      const data = await res.json()
      toast.error(data.error || `Failed to ${action.toLowerCase()} user`)
    }
    fetchUsers()
  }

  async function handleDelete(user) {
    if (!confirm(`Deactivate ${user.name}?`)) return
    const res = await fetch(`/api/users/${user.id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success(`${user.name} deactivated`)
    } else {
      const data = await res.json()
      toast.error(data.error || 'Failed to deactivate user')
    }
    fetchUsers()
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 w-20 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
          <div className="h-9 w-28 rounded-lg animate-pulse" style={{ background: 'var(--gray-100)' }} />
        </div>
        <SkeletonTable rows={6} cols={6} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Users</h1>
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="flex items-center gap-2 btn btn-primary"
        >
          <Plus size={16} /> Add User
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter('')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${!filter ? 'bg-[var(--primary)] text-white' : 'bg-[var(--card-bg)] text-[var(--menu-text)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] border border-[var(--card-border)]'}`}
        >
          All
        </button>
        {ROLES.map(r => (
          <button
            key={r}
            onClick={() => setFilter(r)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === r ? 'bg-[var(--primary)] text-white' : 'bg-[var(--card-bg)] text-[var(--menu-text)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] border border-[var(--card-border)]'}`}
          >
            {ROLE_LABELS[r]}
          </button>
        ))}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="card p-5">
          <h2 className="mb-4 text-sm font-bold text-[var(--foreground)]">{editingUser ? 'Edit User' : 'Create User'}</h2>
          {error && (
            <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">
              {error}
              {errorUpgrade && <> <a href="/billing" className="font-semibold underline">Upgrade your plan →</a></>}
            </p>
          )}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              placeholder="Full Name"
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="form-input"
            />
            <input
              type="email"
              placeholder="Email"
              required
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              className="form-input"
            />
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder={editingUser ? 'New password (leave empty to keep)' : 'Password'}
                required={!editingUser}
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                className="form-input w-full"
                style={{ paddingRight: 38 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded transition-colors"
                style={{ color: 'var(--gray-400)' }}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <select
              value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value })}
              className="form-input"
            >
              {ROLES.map(r => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
            <select
              value={form.designation}
              onChange={e => setForm({ ...form, designation: e.target.value })}
              className="form-input"
            >
              <option value="">Select Designation (optional)</option>
              {Object.entries(DESIGNATIONS).map(([group, items]) => (
                <optgroup key={group} label={group}>
                  {items.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <input
              placeholder="Phone Number"
              required
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
              className="form-input"
            />
            <select
              value={form.teamId}
              onChange={e => setForm({ ...form, teamId: e.target.value })}
              className="form-input"
            >
              <option value="">Select Team (optional)</option>
              {teams.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary">
                {editingUser ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={resetForm} className="btn btn-outline">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto card">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Name</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Email</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Role</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Designation</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Team</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Status</th>
              <th className="px-4 py-3 text-right font-semibold text-[var(--gray-500)]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="table-row">
                <td className="px-4 py-3 font-medium text-[var(--foreground)]">{u.name}</td>
                <td className="px-4 py-3 text-[var(--gray-500)]">{u.email}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-[var(--background)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)]">
                    {ROLE_LABELS[u.role] || u.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-[var(--gray-500)] text-xs">
                  {u.designation || '—'}
                </td>
                <td className="px-4 py-3 text-[var(--gray-500)] text-xs">
                  {u.team?.name || '—'}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${u.isActive ? 'badge-success' : 'badge-danger'}`}>
                    {u.isActive ? 'Active' : 'Blocked'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <button
                      onClick={() => handleToggleBlock(u)}
                      title={u.isActive ? 'Block user' : 'Unblock user'}
                      className={`rounded p-1.5 ${u.isActive ? 'text-[var(--gray-500)] hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400' : 'text-red-400 dark:text-red-500 hover:bg-green-50 dark:hover:bg-green-950 hover:text-green-600 dark:hover:text-green-400'}`}
                    >
                      {u.isActive ? <ShieldBan size={15} /> : <ShieldCheck size={15} />}
                    </button>
                    <button onClick={() => handleEdit(u)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(u)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-[var(--gray-500)]">No users found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
