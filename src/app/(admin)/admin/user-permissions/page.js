'use client'

import { useEffect, useMemo, useState } from 'react'
import { Save, RotateCcw, Search, ShieldCheck, Lock } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'

function formatRole(role) {
  return (role || '').replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export default function UserPermissionsPage() {
  const toast = useToast()
  const [users, setUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedUserId, setSelectedUserId] = useState(null)

  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [draft, setDraft] = useState({}) // { permissionKey: bool }
  const [saving, setSaving] = useState(false)

  // Load all users once. The list is small (~14 in your screenshot) so we
  // pull the lot rather than wiring pagination here.
  useEffect(() => {
    let cancelled = false
    fetch('/api/users?limit=500')
      .then(r => r.json())
      .then(d => {
        if (cancelled) return
        const list = (d.users || []).filter(u => u.isActive !== false)
        setUsers(list)
        if (!selectedUserId && list.length > 0) setSelectedUserId(list[0].id)
      })
      .finally(() => { if (!cancelled) setLoadingUsers(false) })
    return () => { cancelled = true }
  }, [])

  // Fetch the selected user's permission detail.
  useEffect(() => {
    if (!selectedUserId) return
    let cancelled = false
    setLoadingDetail(true)
    setDetail(null)
    fetch(`/api/user-permissions/${selectedUserId}`)
      .then(r => r.json())
      .then(d => {
        if (cancelled) return
        if (d.error) {
          toast.error(d.error)
          return
        }
        setDetail(d)
        // Seed the draft with the user's effective state so toggles start
        // matching what they currently have.
        const initial = {}
        for (const p of d.permissions) initial[p.key] = p.effective
        setDraft(initial)
      })
      .finally(() => { if (!cancelled) setLoadingDetail(false) })
    return () => { cancelled = true }
  }, [selectedUserId, toast])

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return users
    return users.filter(u =>
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q),
    )
  }, [users, search])

  const grouped = useMemo(() => {
    if (!detail) return []
    const byModule = new Map()
    for (const p of detail.permissions) {
      if (!byModule.has(p.module)) byModule.set(p.module, [])
      byModule.get(p.module).push(p)
    }
    return Array.from(byModule.entries()).map(([module, perms]) => ({ module, perms }))
  }, [detail])

  const dirty = useMemo(() => {
    if (!detail) return false
    return detail.permissions.some(p => !!draft[p.key] !== !!p.effective)
  }, [detail, draft])

  const stats = useMemo(() => {
    if (!detail) return { granted: 0, total: 0, customised: 0 }
    let granted = 0
    let customised = 0
    for (const p of detail.permissions) {
      if (draft[p.key]) granted += 1
      if (!!draft[p.key] !== !!p.roleHas) customised += 1
    }
    return { granted, total: detail.permissions.length, customised }
  }, [detail, draft])

  function toggle(key) {
    if (!detail || detail.hardCoded) return
    setDraft(prev => ({ ...prev, [key]: !prev[key] }))
  }

  function reset() {
    if (!detail) return
    const initial = {}
    for (const p of detail.permissions) initial[p.key] = p.effective
    setDraft(initial)
  }

  function resetToRoleDefaults() {
    if (!detail) return
    const initial = {}
    for (const p of detail.permissions) initial[p.key] = p.roleHas
    setDraft(initial)
  }

  async function save() {
    if (!detail || detail.hardCoded) return
    setSaving(true)
    try {
      const res = await fetch(`/api/user-permissions/${detail.user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ effective: draft }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Save failed')
        return
      }
      toast.success('Permissions saved')
      // Re-fetch so the response shows the new role/override resolution.
      const refreshed = await fetch(`/api/user-permissions/${detail.user.id}`).then(r => r.json())
      setDetail(refreshed)
      const initial = {}
      for (const p of refreshed.permissions) initial[p.key] = p.effective
      setDraft(initial)
      // Notify any open Sidebar / UserContext listeners.
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('permissions-updated'))
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'System', 'User Permissions']} title="User Permissions">
        {detail && !detail.hardCoded && (
          <>
            <button
              onClick={resetToRoleDefaults}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
              title="Drop all per-user overrides for this user — collapse back to role defaults"
            >
              <RotateCcw size={14} /> Reset to role defaults
            </button>
            <button
              onClick={reset}
              disabled={saving || !dirty}
              className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
            >
              <RotateCcw size={14} /> Reset
            </button>
            <button
              onClick={save}
              disabled={saving || !dirty}
              className="flex items-center gap-2 btn btn-primary disabled:opacity-50"
            >
              <Save size={14} /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
        {/* User picker */}
        <div className="card overflow-hidden">
          <div className="border-b border-[var(--card-border)] p-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
              <input
                type="text"
                placeholder="Search users..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="form-input w-full pl-9!"
              />
            </div>
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {loadingUsers ? (
              <div className="p-4 text-sm text-[var(--gray-500)]">Loading users…</div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-4 text-sm text-[var(--gray-500)]">No users match.</div>
            ) : (
              filteredUsers.map(u => {
                const active = u.id === selectedUserId
                return (
                  <button
                    key={u.id}
                    onClick={() => setSelectedUserId(u.id)}
                    className={`flex w-full flex-col items-start gap-0.5 border-l-2 px-3 py-2.5 text-left text-sm transition ${
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary-light)]'
                        : 'border-transparent hover:bg-[var(--background)]'
                    }`}
                  >
                    <span className="font-medium text-[var(--foreground)]">{u.name}</span>
                    <span className="text-xs text-[var(--gray-500)]">
                      {formatRole(u.role)} · {u.email}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Permission detail */}
        <div className="space-y-4">
          {!selectedUserId ? (
            <div className="card p-8 text-center text-sm text-[var(--gray-500)]">
              Select a user to manage their permissions.
            </div>
          ) : loadingDetail || !detail ? (
            <div className="card p-8 text-sm text-[var(--gray-500)]">Loading…</div>
          ) : (
            <>
              {/* User header */}
              <div className="card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-base font-bold text-[var(--foreground)]">
                    {detail.user.name}
                  </div>
                  <div className="text-xs text-[var(--gray-500)]">
                    {detail.user.email} · {formatRole(detail.user.role)}
                    {detail.role && ` · template: ${detail.role.label}`}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-[var(--background)] px-2 py-0.5 text-[var(--gray-500)]">
                    {stats.granted}/{stats.total} granted
                  </span>
                  {!detail.hardCoded && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                      {stats.customised} overrides
                    </span>
                  )}
                </div>
              </div>

              {detail.hardCoded && (
                <div className="card flex items-start gap-3 p-4 text-sm text-[var(--foreground)]">
                  <Lock size={18} className="mt-0.5 shrink-0 text-amber-600" />
                  <div>
                    <div className="font-semibold">Permissions hard-coded</div>
                    <div className="text-xs text-[var(--gray-500)] mt-0.5">
                      {detail.user.role === 'admin'
                        ? 'Admin users always have every permission. This is enforced in code and cannot be overridden per-user.'
                        : 'Sub-admin users always have every permission except admin-only ones. To restrict access, change their role first.'}
                    </div>
                  </div>
                </div>
              )}

              {grouped.map(({ module, perms }) => (
                <div key={module} className="card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[var(--card-border)] bg-[var(--background)]/40 px-4 py-2.5">
                    <span className="text-sm font-bold text-[var(--foreground)]">{module}</span>
                    <span className="text-xs text-[var(--gray-500)]">
                      {perms.filter(p => draft[p.key]).length}/{perms.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--card-border)]">
                    {perms.map(p => {
                      const checked = !!draft[p.key]
                      const customised = checked !== p.roleHas
                      return (
                        <label
                          key={p.key}
                          className={`flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer ${
                            detail.hardCoded ? 'cursor-not-allowed opacity-70' : 'hover:bg-[var(--background)]/40'
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-[var(--foreground)]">
                              {p.label}
                            </span>
                            <span className="text-xs font-mono text-[var(--gray-500)]">{p.key}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {customised && !detail.hardCoded && (
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                                checked
                                  ? 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300'
                                  : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                              }`}>
                                <ShieldCheck size={11} />
                                {checked ? 'Granted (override)' : 'Revoked (override)'}
                              </span>
                            )}
                            {!customised && p.roleHas && !detail.hardCoded && (
                              <span className="rounded-full bg-[var(--background)] px-2 py-0.5 text-xs text-[var(--gray-500)]">
                                Role default
                              </span>
                            )}
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={detail.hardCoded}
                              onChange={() => toggle(p.key)}
                              className="h-4 w-4"
                            />
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))}

              {!detail.hardCoded && (
                <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
                  <button
                    onClick={reset}
                    disabled={saving || !dirty}
                    className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] disabled:opacity-50"
                  >
                    Reset
                  </button>
                  <button
                    onClick={save}
                    disabled={saving || !dirty}
                    className="btn btn-primary disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
