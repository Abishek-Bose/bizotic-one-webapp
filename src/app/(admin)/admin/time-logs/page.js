'use client'

import { useState, useEffect, useCallback } from 'react'
import { Clock, LogIn, LogOut, Search, Calendar, Filter, ChevronLeft, ChevronRight } from 'lucide-react'

const ROLE_LABELS = {
  admin: 'Admin',
  bdm: 'BDM',
  team_leader: 'Team Leader',
  team_member: 'Member',
}

export default function TimeLogsPage() {
  const [logs, setLogs] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState('')
  const [selectedDate, setSelectedDate] = useState(today())

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedUser) params.set('userId', selectedUser)
      if (selectedDate) params.set('date', selectedDate)
      const res = await fetch(`/api/time-logs?${params}`)
      const data = await res.json()
      setLogs(data.logs || [])
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [selectedUser, selectedDate])

  useEffect(() => {
    fetch('/api/users')
      .then(res => res.json())
      .then(data => setUsers(data.users || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  // Group logs by user for the selected date
  const groupedByUser = groupLogsByUser(logs)

  function shiftDate(days) {
    const d = new Date(selectedDate)
    d.setDate(d.getDate() + days)
    setSelectedDate(formatDate(d))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Time Logs</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Track login and logout times for all users
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Date navigation */}
        <div className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 w-full sm:w-auto">
          <button
            onClick={() => shiftDate(-1)}
            className="p-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <ChevronLeft size={16} />
          </button>
          <div className="flex items-center gap-2 px-1">
            <Calendar size={14} className="text-zinc-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="border-0 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 outline-none"
            />
          </div>
          <button
            onClick={() => shiftDate(1)}
            className="p-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            disabled={selectedDate === today()}
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Today button */}
        {selectedDate !== today() && (
          <button
            onClick={() => setSelectedDate(today())}
            className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            Today
          </button>
        )}

        {/* User filter */}
        <div className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 w-full sm:w-auto">
          <Filter size={14} className="text-zinc-400" />
          <select
            value={selectedUser}
            onChange={e => setSelectedUser(e.target.value)}
            className="border-0 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 outline-none w-full [&>option]:bg-white [&>option]:text-zinc-900 dark:[&>option]:bg-zinc-800 dark:[&>option]:text-zinc-100"
          >
            <option value="">All Users</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name} ({ROLE_LABELS[u.role] || u.role})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
              <div className="h-5 w-40 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse mb-3" />
              <div className="space-y-2">
                <div className="h-4 w-full rounded bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                <div className="h-4 w-3/4 rounded bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : groupedByUser.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-12 text-center">
          <Clock size={40} className="mx-auto text-zinc-300 dark:text-zinc-600 mb-3" />
          <p className="text-sm text-zinc-500 dark:text-zinc-400">No time logs for this date</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByUser.map(group => (
            <UserTimeCard key={group.user.id} group={group} />
          ))}
        </div>
      )}
    </div>
  )
}

function UserTimeCard({ group }) {
  const { user, entries } = group
  const firstLogin = entries.filter(e => e.action === 'login').at(-1)
  const lastLogout = entries.filter(e => e.action === 'logout').at(0)
  const totalTime = calcTotalTime(entries)

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      {/* User header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          {user.profilePicture ? (
            <img src={user.profilePicture} alt={user.name} className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-700 text-sm font-bold text-zinc-600 dark:text-zinc-300">
              {user.name?.charAt(0)?.toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{user.name}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {ROLE_LABELS[user.role] || user.role} &middot; {user.email}
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right pl-12 sm:pl-0">
          {totalTime && (
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{totalTime}</p>
          )}
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            {firstLogin ? formatTime(firstLogin.timestamp) : '—'}
            {' → '}
            {lastLogout ? formatTime(lastLogout.timestamp) : 'Active'}
          </p>
        </div>
      </div>

      {/* Timeline entries */}
      <div className="px-4 py-3">
        <div className="relative space-y-0">
          {entries.map((entry, idx) => (
            <div key={entry.id} className="flex items-center gap-3 py-1.5">
              {/* Timeline dot & line */}
              <div className="relative flex flex-col items-center">
                <div className={`h-2.5 w-2.5 rounded-full ${entry.action === 'login' ? 'bg-green-500' : 'bg-red-400'}`} />
                {idx < entries.length - 1 && (
                  <div className="absolute top-3 h-6 w-px bg-zinc-200 dark:bg-zinc-700" />
                )}
              </div>

              {/* Icon */}
              <div className={`rounded-md p-1 ${entry.action === 'login' ? 'bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400' : 'bg-red-50 dark:bg-red-950 text-red-500 dark:text-red-400'}`}>
                {entry.action === 'login' ? <LogIn size={14} /> : <LogOut size={14} />}
              </div>

              {/* Details */}
              <div className="flex-1">
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {entry.action === 'login' ? 'Logged in' : 'Logged out'}
                </span>
              </div>
              <span className="text-sm tabular-nums text-zinc-500 dark:text-zinc-400">
                {formatTime(entry.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function groupLogsByUser(logs) {
  const map = new Map()
  for (const log of logs) {
    const uid = log.user.id
    if (!map.has(uid)) {
      map.set(uid, { user: log.user, entries: [] })
    }
    map.get(uid).entries.push(log)
  }
  return Array.from(map.values())
}

function calcTotalTime(entries) {
  let total = 0
  // entries are desc, reverse for chronological
  const sorted = [...entries].reverse()
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].action === 'login') {
      const logout = sorted.slice(i + 1).find(e => e.action === 'logout')
      if (logout) {
        total += new Date(logout.timestamp) - new Date(sorted[i].timestamp)
      } else {
        // Still logged in — count until now
        total += Date.now() - new Date(sorted[i].timestamp)
      }
    }
  }

  if (total === 0) return null
  const hours = Math.floor(total / 3600000)
  const mins = Math.floor((total % 3600000) / 60000)
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m`
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function formatDate(d) {
  return d.toISOString().split('T')[0]
}

function today() {
  return formatDate(new Date())
}
