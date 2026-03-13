'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Users, Eye } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import Link from 'next/link'

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingTeam, setEditingTeam] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', leaderId: '' })
  const [leaders, setLeaders] = useState([])
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchTeams() {
    const params = new URLSearchParams({ page: String(page), limit: '10' })
    const res = await fetch(`/api/teams?${params}`)
    const data = await res.json()
    setTeams(data.teams || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  async function fetchLeaders() {
    const res = await fetch('/api/users?role=team_leader&limit=100')
    const data = await res.json()
    setLeaders(data.users || [])
  }

  useEffect(() => { fetchTeams() }, [page])

  function resetForm() {
    setForm({ name: '', description: '', leaderId: '' })
    setEditingTeam(null)
    setShowForm(false)
    setError('')
  }

  function handleAdd() {
    resetForm()
    fetchLeaders()
    setShowForm(true)
  }

  function handleEdit(team) {
    setForm({ name: team.name, description: team.description || '', leaderId: team.leaderId })
    setEditingTeam(team)
    fetchLeaders()
    setShowForm(true)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const url = editingTeam ? `/api/teams/${editingTeam.id}` : '/api/teams'
    const method = editingTeam ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error)
      return
    }

    toast.success(editingTeam ? 'Team updated' : 'Team created')
    resetForm()
    fetchTeams()
  }

  async function handleDelete(team) {
    if (!confirm(`Delete team "${team.name}"? All members will be unassigned.`)) return
    const res = await fetch(`/api/teams/${team.id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success(`Team "${team.name}" deleted`)
      fetchTeams()
    } else {
      const data = await res.json()
      toast.error(data.error || 'Failed to delete team')
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 w-20 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
          <div className="h-9 w-28 rounded-lg bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        </div>
        <SkeletonTable rows={5} cols={5} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Teams</h1>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus size={16} /> Create Team
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h2 className="mb-4 text-sm font-bold text-zinc-900 dark:text-zinc-100">
            {editingTeam ? 'Edit Team' : 'Create Team'}
          </h2>
          {error && <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              placeholder="Team Name"
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <select
              required
              value={form.leaderId}
              onChange={e => setForm({ ...form, leaderId: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            >
              <option value="">Select Team Leader</option>
              {leaders.map(l => (
                <option key={l.id} value={l.id}>{l.name} ({l.email})</option>
              ))}
            </select>
            <textarea
              placeholder="Description (optional)"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="sm:col-span-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 resize-none"
            />
            <div className="flex gap-2">
              <button type="submit" className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200">
                {editingTeam ? 'Update' : 'Create'}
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
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Team Name</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Leader</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Members</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Created</th>
              <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {teams.map(t => (
              <tr key={t.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{t.name}</p>
                  {t.description && <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{t.description}</p>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {t.leader?.profilePicture ? (
                      <img src={t.leader.profilePicture} alt="" className="h-6 w-6 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                        {t.leader?.name?.charAt(0)?.toUpperCase()}
                      </div>
                    )}
                    <span className="text-zinc-700 dark:text-zinc-300">{t.leader?.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                    <Users size={14} /> {t._count?.members || 0}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">
                  {new Date(t.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Link
                      href={`/admin/teams/${t.id}`}
                      className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300"
                      title="View & manage members"
                    >
                      <Eye size={15} />
                    </Link>
                    <button onClick={() => handleEdit(t)} className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300" title="Edit team">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(t)} className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400" title="Delete team">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {teams.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No teams yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
