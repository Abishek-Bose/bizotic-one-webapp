'use client'

import { useState, useEffect, use } from 'react'
import { ArrowLeft, UserPlus, UserMinus, Users, Shield } from 'lucide-react'
import { SkeletonCard } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Link from 'next/link'

const ROLE_LABELS = { admin: 'Admin', 'sub-admin': 'Sub-Admin', bdm: 'BDM', team_leader: 'Team Leader', team_member: 'Team Member' }

export default function TeamDetailPage({ params }) {
  const { id } = use(params)
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [availableUsers, setAvailableUsers] = useState([])
  const [selectedUsers, setSelectedUsers] = useState([])
  const [adding, setAdding] = useState(false)
  const toast = useToast()

  async function fetchTeam() {
    const res = await fetch(`/api/teams/${id}`)
    const data = await res.json()
    setTeam(data.team)
    setLoading(false)
  }

  async function fetchAvailableUsers() {
    // Get team leaders and members without a team
    const res = await fetch('/api/users?limit=100')
    const data = await res.json()
    const users = (data.users || []).filter(
      u => ['team_leader', 'team_member'].includes(u.role) && !u.teamId && u.isActive
    )
    setAvailableUsers(users)
  }

  useEffect(() => { fetchTeam() }, [id])

  function openAddModal() {
    fetchAvailableUsers()
    setSelectedUsers([])
    setShowAddModal(true)
  }

  function toggleUser(userId) {
    setSelectedUsers(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    )
  }

  async function handleAddMembers() {
    if (selectedUsers.length === 0) return
    setAdding(true)
    const res = await fetch(`/api/teams/${id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userIds: selectedUsers }),
    })
    const data = await res.json()
    if (res.ok) {
      toast.success(data.message)
      setShowAddModal(false)
      fetchTeam()
    } else {
      toast.error(data.error)
    }
    setAdding(false)
  }

  async function handleRemoveMember(userId, userName) {
    if (!confirm(`Remove ${userName} from this team?`)) return
    const res = await fetch(`/api/teams/${id}/members`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userIds: [userId] }),
    })
    const data = await res.json()
    if (res.ok) {
      toast.success(`${userName} removed from team`)
      fetchTeam()
    } else {
      toast.error(data.error)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-40 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
        <SkeletonCard />
      </div>
    )
  }

  if (!team) {
    return <p className="text-[var(--gray-500)]">Team not found</p>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/admin/teams" className="rounded-lg p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>{team.name}</h1>
          {team.description && <p className="text-sm text-[var(--gray-500)]">{team.description}</p>}
        </div>
      </div>

      {/* Team Info */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs font-medium text-[var(--gray-500)] mb-2">Team Leader</p>
          <div className="flex items-center gap-3">
            {team.leader?.profilePicture ? (
              <img src={team.leader.profilePicture} alt="" className="h-10 w-10 rounded-full object-cover" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-white dark:text-[var(--foreground)]">
                {team.leader?.name?.charAt(0)?.toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-medium text-[var(--foreground)]">{team.leader?.name}</p>
              <p className="text-xs text-[var(--gray-500)]">{team.leader?.email}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-[var(--gray-500)] mb-2">Total Members</p>
          <p className="flex items-center gap-2 text-2xl font-bold text-[var(--foreground)]">
            <Users size={22} className="text-[var(--gray-500)]" /> {team.members?.length || 0}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-[var(--gray-500)] mb-2">Created</p>
          <p className="text-sm font-medium text-[var(--foreground)]">
            {new Date(team.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Members Section */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[var(--foreground)]">Members</h2>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 rounded-lg bg-[var(--foreground)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 dark:bg-[var(--background)] dark:text-[var(--foreground)] dark:hover:bg-[var(--gray-100)]"
        >
          <UserPlus size={14} /> Add Members
        </button>
      </div>

      <div className="overflow-x-auto card">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Member</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Role</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Email</th>
              <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Status</th>
              <th className="px-4 py-3 text-right font-semibold text-[var(--gray-500)]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {team.members?.map(m => (
              <tr key={m.id} className="table-row">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {m.profilePicture ? (
                      <img src={m.profilePicture} alt="" className="h-8 w-8 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--background)] text-xs font-medium text-[var(--gray-500)] dark:text-[var(--foreground)]">
                        {m.name?.charAt(0)?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-[var(--foreground)]">{m.name}</p>
                      {m.employeeId && <p className="text-xs text-[var(--gray-500)]">EMP-{m.employeeId}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    m.id === team.leaderId
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                      : 'bg-[var(--background)] text-[var(--foreground)] dark:bg-[var(--card-bg)] dark:text-[var(--foreground)]'
                  }`}>
                    {m.id === team.leaderId && <Shield size={11} />}
                    {ROLE_LABELS[m.role] || m.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-[var(--gray-500)]">{m.email}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${m.isActive ? 'badge-success' : 'badge-danger'}`}>
                    {m.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {m.id !== team.leaderId && (
                    <button
                      onClick={() => handleRemoveMember(m.id, m.name)}
                      className="flex items-center gap-1 ml-auto rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
                      title="Remove from team"
                    >
                      <UserMinus size={13} /> Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {(!team.members || team.members.length === 0) && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-[var(--gray-500)]">No members in this team</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Members Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowAddModal(false)}>
          <div className="w-full max-w-md rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--foreground)] mb-4">Add Members to {team.name}</h3>

            {availableUsers.length === 0 ? (
              <p className="text-sm text-[var(--gray-500)] py-4 text-center">No available users without a team</p>
            ) : (
              <div className="max-h-64 overflow-y-auto space-y-1">
                {availableUsers.map(u => (
                  <label
                    key={u.id}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 cursor-pointer transition-colors ${
                      selectedUsers.includes(u.id)
                        ? 'bg-[var(--background)]'
                        : 'hover:bg-[var(--table-row-hover)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(u.id)}
                      onChange={() => toggleUser(u.id)}
                      className="rounded border-[var(--card-border)] dark:border-[var(--card-border)]"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--foreground)]">{u.name}</p>
                      <p className="text-xs text-[var(--gray-500)]">{u.email} · {ROLE_LABELS[u.role]}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-[var(--card-border)]">
              <button
                onClick={() => setShowAddModal(false)}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                onClick={handleAddMembers}
                disabled={selectedUsers.length === 0 || adding}
                className="btn btn-primary disabled:opacity-50"
              >
                {adding ? 'Adding...' : `Add ${selectedUsers.length || ''} Member${selectedUsers.length !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
