'use client'

import { useState, useEffect } from 'react'
import { Search, MoreVertical } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import Link from 'next/link'

export default function AdminDepartmentsPage() {
  const [loading, setLoading] = useState(true)
  const [teams, setTeams] = useState([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function fetchTeams() {
      try {
        const res = await fetch('/api/teams?limit=100')
        const data = await res.json()
        setTeams(data.teams || [])
      } catch {
        setTeams([])
      }
      setLoading(false)
    }
    fetchTeams()
  }, [])

  const filtered = teams.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6">
      {/* Page header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Departments</h1>
          <span
            className="text-xs font-semibold px-1.5 py-0.5 rounded"
            style={{ background: 'var(--success)', color: '#fff', minWidth: 24, textAlign: 'center' }}
          >
            {filtered.length}
          </span>
        </div>
      </div>
      {/* Breadcrumb */}
      <p className="text-xs mb-5" style={{ color: 'var(--gray-500)' }}>
        Home &nbsp;&rsaquo;&nbsp; Departments
      </p>

      {/* Search + Add */}
      <div className="flex items-center justify-between mb-4">
        <div className="relative" style={{ width: 200 }}>
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--gray-400)' }} />
          <input
            type="text"
            placeholder="Search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full"
            style={{
              height: 36,
              fontSize: 13,
              padding: '0 12px 0 32px',
              background: 'transparent',
              color: 'var(--foreground)',
              border: '1px solid var(--border-color)',
              borderRadius: 6,
              outline: 'none',
            }}
          />
        </div>
        <Link href="/admin/teams" className="btn btn-primary btn-sm">
          Add Department
        </Link>
      </div>

      {/* Cards grid */}
      {loading ? (
        <SkeletonTable rows={3} cols={3} />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-sm" style={{ color: 'var(--gray-500)' }}>
          No departments found
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(team => (
            <div key={team.id} className="card" style={{ padding: 0 }}>
              {/* Card top */}
              <div className="flex items-center justify-between" style={{ padding: '16px 16px 12px' }}>
                <span className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>
                  {team.name}
                </span>
                <button
                  className="p-1 rounded transition-colors"
                  style={{ color: 'var(--gray-500)' }}
                >
                  <MoreVertical size={16} />
                </button>
              </div>

              {/* Separator */}
              <div style={{ height: 1, background: 'var(--border-color)' }} />

              {/* Middle - leader info */}
              <div className="flex items-center gap-3" style={{ padding: '14px 16px' }}>
                {team.leader?.profilePicture ? (
                  <img
                    src={team.leader.profilePicture}
                    alt=""
                    className="rounded-full object-cover"
                    style={{ width: 40, height: 40 }}
                  />
                ) : (
                  <div
                    className="flex items-center justify-center rounded-full text-sm font-medium"
                    style={{
                      width: 40,
                      height: 40,
                      background: 'var(--primary-light)',
                      color: 'var(--primary)',
                    }}
                  >
                    {team.leader?.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--foreground)' }}>
                    {team.leader?.name || 'No leader assigned'}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--gray-500)' }}>Department Head</p>
                </div>
                <span
                  className="text-xs font-medium px-2.5 py-1 rounded-full"
                  style={{ background: 'var(--success)', color: '#fff' }}
                >
                  Active
                </span>
              </div>

              {/* Bottom - member count */}
              <div style={{ padding: '0 16px 14px' }}>
                <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
                  Total Members: {team._count?.members ?? 0}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
