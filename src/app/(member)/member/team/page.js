'use client'

import { useState, useEffect } from 'react'
import { Users, Mail, Phone, Hash, Shield } from 'lucide-react'
import { SkeletonCard } from '@/components/Skeleton'

const ROLE_LABELS = { team_leader: 'Team Leader', team_member: 'Team Member' }

export default function MemberTeamPage() {
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [noTeam, setNoTeam] = useState(false)

  useEffect(() => {
    async function fetchTeam() {
      // Get current user to find their teamId
      const meRes = await fetch('/api/auth/me')
      const meData = await meRes.json()

      if (!meData.user?.teamId) {
        setNoTeam(true)
        setLoading(false)
        return
      }

      const res = await fetch(`/api/teams/${meData.user.teamId}`)
      if (res.ok) {
        const data = await res.json()
        setTeam(data.team)
      } else {
        setNoTeam(true)
      }
      setLoading(false)
    }
    fetchTeam()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-28 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
        <SkeletonCard />
      </div>
    )
  }

  if (noTeam || !team) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Users size={48} className="text-[var(--gray-300)] mb-4" />
        <h2 className="text-lg font-bold text-[var(--foreground)]">No Team Assigned</h2>
        <p className="text-sm text-[var(--gray-500)] mt-1">You are not assigned to any team yet. Contact your admin.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>My Team</h1>

      {/* Team Info */}
      <div className="card p-5">
        <h2 className="text-lg font-bold text-[var(--foreground)]">{team.name}</h2>
        {team.description && <p className="text-sm text-[var(--gray-500)] mt-1">{team.description}</p>}
        <div className="flex flex-wrap items-center gap-4 mt-3">
          <span className="flex items-center gap-2 text-sm text-[var(--gray-500)]">
            <Users size={15} /> {team.members?.length || 0} members
          </span>
          <span className="flex items-center gap-2 text-sm text-[var(--gray-500)]">
            <Shield size={15} /> Led by {team.leader?.name}
          </span>
        </div>
      </div>

      {/* Members */}
      <h2 className="text-sm font-bold text-[var(--foreground)]">Team Members</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {team.members?.map(m => (
          <div key={m.id} className="card p-4">
            <div className="flex items-center gap-3">
              {m.profilePicture ? (
                <img src={m.profilePicture} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--background)] text-sm font-bold text-[var(--gray-500)] dark:text-[var(--foreground)]">
                  {m.name?.charAt(0)?.toUpperCase()}
                </div>
              )}
              <div>
                <p className="font-medium text-[var(--foreground)]">{m.name}</p>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  m.id === team.leaderId
                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-900 dark:text-amber-300'
                    : 'bg-[var(--background)] text-[var(--gray-500)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)]'
                }`}>
                  {m.id === team.leaderId && <Shield size={10} />}
                  {ROLE_LABELS[m.role] || m.role}
                </span>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[var(--gray-500)]">
                <Mail size={12} /> {m.email}
              </div>
              {m.phone && (
                <div className="flex items-center gap-2 text-xs text-[var(--gray-500)]">
                  <Phone size={12} /> {m.phone}
                </div>
              )}
              {m.employeeId && (
                <div className="flex items-center gap-2 text-xs text-[var(--gray-500)]">
                  <Hash size={12} /> EMP-{m.employeeId}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
