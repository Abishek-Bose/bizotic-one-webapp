'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, ShieldBan, ShieldCheck } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'

const ROLES = ['admin', 'bdm', 'team_leader', 'team_member']
const ROLE_LABELS = { admin: 'Admin', bdm: 'BDM', team_leader: 'Team Leader', team_member: 'Team Member' }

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
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'team_member', designation: '', teamId: '', phone: '', employeeId: '' })
  const [error, setError] = useState('')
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
    setForm({ name: '', email: '', password: '', role: 'team_member', designation: '', teamId: '', phone: '', employeeId: '' })
    setEditingUser(null)
    setShowForm(false)
    setError('')
  }

  function handleEdit(user) {
    setForm({ name: user.name, email: user.email, password: '', role: user.role, designation: user.designation || '', teamId: user.teamId || '', phone: user.phone || '', employeeId: user.employeeId || '' })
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
      return
    }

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
          <div className="h-6 w-20 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
          <div className="h-9 w-28 rounded-lg bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        </div>
        <SkeletonTable rows={6} cols={6} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Users</h1>
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus size={16} /> Add User
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter('')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${!filter ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'}`}
        >
          All
        </button>
        {ROLES.map(r => (
          <button
            key={r}
            onClick={() => setFilter(r)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === r ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'}`}
          >
            {ROLE_LABELS[r]}
          </button>
        ))}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h2 className="mb-4 text-sm font-bold text-zinc-900 dark:text-zinc-100">{editingUser ? 'Edit User' : 'Create User'}</h2>
          {error && <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              placeholder="Full Name"
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <input
              type="email"
              placeholder="Email"
              required
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <input
              type="password"
              placeholder={editingUser ? 'New password (leave empty to keep)' : 'Password'}
              required={!editingUser}
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <select
              value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            >
              {ROLES.map(r => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
            <select
              value={form.designation}
              onChange={e => setForm({ ...form, designation: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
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
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <input
              placeholder="Employee ID"
              required
              value={form.employeeId}
              onChange={e => setForm({ ...form, employeeId: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <select
              required
              value={form.teamId}
              onChange={e => setForm({ ...form, teamId: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            >
              <option value="">Select Team</option>
              {teams.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button type="submit" className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200">
                {editingUser ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Name</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Email</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Role</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Designation</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Team</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
              <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{u.name}</td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{u.email}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    {ROLE_LABELS[u.role] || u.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400 text-xs">
                  {u.designation || '—'}
                </td>
                <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400 text-xs">
                  {u.team?.name || '—'}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${u.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-50 text-red-600 dark:bg-red-900 dark:text-red-300'}`}>
                    {u.isActive ? 'Active' : 'Blocked'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <button
                      onClick={() => handleToggleBlock(u)}
                      title={u.isActive ? 'Block user' : 'Unblock user'}
                      className={`rounded p-1.5 ${u.isActive ? 'text-zinc-400 dark:text-zinc-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400' : 'text-red-400 dark:text-red-500 hover:bg-green-50 dark:hover:bg-green-950 hover:text-green-600 dark:hover:text-green-400'}`}
                    >
                      {u.isActive ? <ShieldBan size={15} /> : <ShieldCheck size={15} />}
                    </button>
                    <button onClick={() => handleEdit(u)} className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(u)} className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No users found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
