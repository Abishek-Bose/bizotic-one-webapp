'use client'

import { useState, useEffect, use } from 'react'
import { ArrowLeft, UserPlus, UserMinus, Users, Shield } from 'lucide-react'
import { SkeletonCard } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Link from 'next/link'

const ROLE_LABELS = { admin: 'Admin', bdm: 'BDM', team_leader: 'Team Leader', team_member: 'Team Member' }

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
        <div className="h-6 w-40 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <SkeletonCard />
      </div>
    )
  }

  if (!team) {
    return <p className="text-zinc-500 dark:text-zinc-400">Team not found</p>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/admin/teams" className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{team.name}</h1>
          {team.description && <p className="text-sm text-zinc-500 dark:text-zinc-400">{team.description}</p>}
        </div>
      </div>

      {/* Team Info */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">Team Leader</p>
          <div className="flex items-center gap-3">
            {team.leader?.profilePicture ? (
              <img src={team.leader.profilePicture} alt="" className="h-10 w-10 rounded-full object-cover" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 dark:bg-zinc-100 text-sm font-bold text-white dark:text-zinc-900">
                {team.leader?.name?.charAt(0)?.toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{team.leader?.name}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{team.leader?.email}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">Total Members</p>
          <p className="flex items-center gap-2 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            <Users size={22} className="text-zinc-400" /> {team.members?.length || 0}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">Created</p>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {new Date(team.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Members Section */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Members</h2>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <UserPlus size={14} /> Add Members
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Member</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Role</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Email</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
              <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {team.members?.map(m => (
              <tr key={m.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {m.profilePicture ? (
                      <img src={m.profilePicture} alt="" className="h-8 w-8 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                        {m.name?.charAt(0)?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{m.name}</p>
                      {m.employeeId && <p className="text-xs text-zinc-400 dark:text-zinc-500">EMP-{m.employeeId}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    m.id === team.leaderId
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                      : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}>
                    {m.id === team.leaderId && <Shield size={11} />}
                    {ROLE_LABELS[m.role] || m.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{m.email}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${m.isActive ? 'bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-50 text-red-600 dark:bg-red-900 dark:text-red-300'}`}>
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
              <tr><td colSpan={5} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No members in this team</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Members Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowAddModal(false)}>
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-4">Add Members to {team.name}</h3>

            {availableUsers.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4 text-center">No available users without a team</p>
            ) : (
              <div className="max-h-64 overflow-y-auto space-y-1">
                {availableUsers.map(u => (
                  <label
                    key={u.id}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 cursor-pointer transition-colors ${
                      selectedUsers.includes(u.id)
                        ? 'bg-zinc-100 dark:bg-zinc-800'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(u.id)}
                      onChange={() => toggleUser(u.id)}
                      className="rounded border-zinc-300 dark:border-zinc-600"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{u.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{u.email} · {ROLE_LABELS[u.role]}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
              >
                Cancel
              </button>
              <button
                onClick={handleAddMembers}
                disabled={selectedUsers.length === 0 || adding}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 disabled:opacity-50"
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
