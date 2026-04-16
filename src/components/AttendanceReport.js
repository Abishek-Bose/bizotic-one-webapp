'use client'

import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, UserCheck, UserX, Clock, CalendarDays, Timer, Hourglass, AlarmClock, Pencil, X, Check, Users, Plane } from 'lucide-react'
import { useToast } from '@/components/Toast'
import { SkeletonTable, SkeletonTableCard } from '@/components/Skeleton'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const OFFICE_HOURS = 9 // 10:00 AM to 7:00 PM

const STATUS_COLORS = {
  PRESENT: 'bg-green-50 text-green-700 dark:bg-green-900/50 dark:text-green-300',
  ABSENT: 'bg-red-50 text-red-600 dark:bg-red-900/50 dark:text-red-300',
  HALF_DAY: 'bg-amber-50 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
  HOLIDAY: 'bg-blue-50 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
}

function formatTime(dt) {
  if (!dt) return '—'
  const d = new Date(dt)
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
}

function formatDate(dt) {
  return new Date(dt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

function formatDayName(dt) {
  return new Date(dt).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' })
}

function getOvertime(totalHours) {
  if (!totalHours || totalHours <= OFFICE_HOURS) return 0
  return Math.round((totalHours - OFFICE_HOURS) * 100) / 100
}

function formatHours(h) {
  if (!h && h !== 0) return '—'
  const hrs = Math.floor(h)
  const mins = Math.round((h - hrs) * 60)
  if (hrs === 0) return `${mins}m`
  if (mins === 0) return `${hrs}h`
  return `${hrs}h ${mins}m`
}

// Reference design — pastel tile bg, solid icon box in the corner, bold value,
// pill chip for the rate. Decorative circle bleeds out via overflow-hidden.
const TILE_TONES = {
  green:  { bg: 'bg-[#e8f9e8] dark:bg-green-950/40',  icon: 'bg-[#1ABE17]', chipBg: 'bg-[#1ABE17]/10',  chipText: 'text-[#1ABE17]',  deco: 'bg-[#1ABE17]/15' },
  blue:   { bg: 'bg-[#eaf2fd] dark:bg-blue-950/40',   icon: 'bg-[#2F80ED]', chipBg: 'bg-[#2F80ED]/10',  chipText: 'text-[#2F80ED]',  deco: 'bg-[#2F80ED]/15' },
  red:    { bg: 'bg-[#fde9e9] dark:bg-red-950/40',    icon: 'bg-[#EF1E1E]', chipBg: 'bg-[#EF1E1E]/10',  chipText: 'text-[#EF1E1E]',  deco: 'bg-[#EF1E1E]/15' },
  orange: { bg: 'bg-[#FFF0EB] dark:bg-orange-950/40', icon: 'bg-[#EF5E25]', chipBg: 'bg-[#EF5E25]/10',  chipText: 'text-[#EF5E25]',  deco: 'bg-[#EF5E25]/15' },
}

// 32px circular avatar matching the reference — image if available, otherwise
// a coloured initials bubble derived from the name so the column never shows a
// broken image icon.
function UserAvatar({ name, src, size = 32 }) {
  const initials = (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join('') || '?'
  // Stable pastel from the name — keeps the same colour across renders.
  const hue = Array.from(name || '?').reduce((a, c) => (a + c.charCodeAt(0)) % 360, 0)
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name || ''}
        width={size}
        height={size}
        className="rounded-full border border-[var(--card-border)] object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      className="inline-flex items-center justify-center rounded-full border border-[var(--card-border)] text-xs font-semibold shrink-0"
      style={{
        width: size,
        height: size,
        background: `hsl(${hue}, 70%, 90%)`,
        color: `hsl(${hue}, 55%, 30%)`,
      }}
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}

function SnapshotTile({ label, value, chip, Icon, tone }) {
  const t = TILE_TONES[tone] || TILE_TONES.blue
  return (
    <div className={`relative overflow-hidden rounded-xl ${t.bg} p-5 min-h-[130px]`}>
      <span className={`absolute -top-6 -right-6 h-24 w-24 rounded-full ${t.deco} pointer-events-none`} aria-hidden="true" />
      <div className={`relative inline-flex h-10 w-10 items-center justify-center rounded-lg ${t.icon} text-white shadow-sm`}>
        <Icon size={18} />
      </div>
      <p className="relative mt-4 text-3xl font-bold text-slate-900 dark:text-slate-50">{value}</p>
      <div className="relative mt-1 flex items-center justify-between">
        <span className="text-xs text-slate-600 dark:text-slate-300">{label}</span>
        <span className={`rounded-full ${t.chipBg} ${t.chipText} px-2 py-0.5 text-[10px] font-semibold`}>{chip}</span>
      </div>
    </div>
  )
}

const EXPORT_COLUMNS = [
  { label: 'Date', accessor: r => formatDate(r.date) },
  { label: 'Day', accessor: r => formatDayName(r.date) },
  { label: 'User', accessor: r => r.user?.name || '' },
  { label: 'Check In', accessor: r => formatTime(r.checkIn) },
  { label: 'Check Out', accessor: r => formatTime(r.checkOut) },
  { label: 'Working Hours', accessor: r => r.totalHours ? formatHours(r.totalHours) : '—' },
  { label: 'Overtime', accessor: r => { const ot = getOvertime(r.totalHours); return ot > 0 ? formatHours(ot) : '—' } },
  { label: 'Late', accessor: r => r.isLate ? 'Yes' : 'No' },
  { label: 'Status', accessor: r => r.status },
]

export default function AttendanceReport() {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [records, setRecords] = useState([])
  const [summary, setSummary] = useState({ present: 0, absent: 0, halfDay: 0, totalHours: 0 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [isAdmin, setIsAdmin] = useState(false)
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState('')
  const [editRecord, setEditRecord] = useState(null)
  const [editForm, setEditForm] = useState({ checkIn: '', checkOut: '', status: '', notes: '' })
  const [editSaving, setEditSaving] = useState(false)
  const [todaySnapshot, setTodaySnapshot] = useState(null)
  const toast = useToast()

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => {
        const admin = d.user?.role === 'admin'
        setIsAdmin(admin)
        if (admin) {
          fetch('/api/users?limit=200')
            .then(r => r.json())
            .then(d => setUsers(d.users || []))
            .catch(() => {})
          fetch('/api/attendance/today-summary')
            .then(r => r.ok ? r.json() : null)
            .then(d => { if (d) setTodaySnapshot(d) })
            .catch(() => {})
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ month: String(month), year: String(year), page: String(page), limit: '31' })
    if (isAdmin && selectedUser) params.set('userId', selectedUser)
    else if (isAdmin && !selectedUser) params.set('userId', 'all')

    fetch(`/api/attendance?${params}`)
      .then(r => r.json())
      .then(data => {
        setRecords(data.records || [])
        setSummary(data.summary || { present: 0, absent: 0, halfDay: 0, totalHours: 0 })
        setTotalPages(data.totalPages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [month, year, page, isAdmin, selectedUser])

  useEffect(() => { setPage(1) }, [month, year, selectedUser])

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }

  function nextMonth() {
    if (month === 12) { setMonth(1); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  function openEdit(record) {
    setEditRecord(record)
    setEditForm({
      checkIn: record.checkIn ? new Date(record.checkIn).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).slice(0, 16) : '',
      checkOut: record.checkOut ? new Date(record.checkOut).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).slice(0, 16) : '',
      status: record.status,
      notes: record.notes || '',
    })
  }

  async function handleEditSave() {
    if (!editRecord) return
    setEditSaving(true)
    try {
      const body = {
        checkIn: editForm.checkIn ? new Date(editForm.checkIn).toISOString() : null,
        checkOut: editForm.checkOut ? new Date(editForm.checkOut).toISOString() : null,
        status: editForm.status,
        notes: editForm.notes,
      }
      const res = await fetch(`/api/attendance/${editRecord.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to update')
      } else {
        toast.success('Attendance updated')
        setEditRecord(null)
        // Refresh records
        const params = new URLSearchParams({ month: String(month), year: String(year), page: String(page), limit: '31' })
        if (isAdmin && selectedUser) params.set('userId', selectedUser)
        else if (isAdmin && !selectedUser) params.set('userId', 'all')
        const refreshRes = await fetch(`/api/attendance?${params}`)
        const refreshData = await refreshRes.json()
        setRecords(refreshData.records || [])
        setSummary(refreshData.summary || summary)
      }
    } catch {
      toast.error('Network error')
    }
    setEditSaving(false)
  }

  // Calculate overtime summary
  const totalOvertime = records.reduce((sum, r) => sum + getOvertime(r.totalHours), 0)
  const totalOvertimeRounded = Math.round(totalOvertime * 100) / 100

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-40 rounded bg-[var(--background)] animate-pulse" />
        <div className="flex gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-20 flex-1 rounded-xl bg-[var(--background)] animate-pulse" />
          ))}
        </div>
        <SkeletonTableCard rows={10} cols={8} />
      </div>
    )
  }

  const colCount = isAdmin ? 12 : 10

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[var(--foreground)]">Attendance Report</h1>
        <div className="flex flex-wrap items-center gap-3">
          <ExportButton columns={EXPORT_COLUMNS} rows={records} filename={`attendance-${MONTHS[month - 1]}-${year}`} title="Attendance Report" />

          {/* Month navigation */}
          <div className="flex items-center gap-1 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)]">
            <button onClick={prevMonth} className="p-2 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 text-sm font-medium text-[var(--foreground)] min-w-[120px] text-center">
              {MONTHS[month - 1]} {year}
            </span>
            <button onClick={nextMonth} className="p-2 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Admin: User filter */}
          {isAdmin && (
            <select
              value={selectedUser}
              onChange={e => setSelectedUser(e.target.value)}
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none"
            >
              <option value="">All Users</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Today Snapshot (admin only) */}
      {isAdmin && todaySnapshot && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SnapshotTile
            label="Total Employees"
            value={todaySnapshot.totalEmployees}
            chip="Active"
            Icon={Users}
            tone="green"
          />
          <SnapshotTile
            label="Present Today"
            value={todaySnapshot.presentToday}
            chip={`${todaySnapshot.rates.present}%`}
            Icon={UserCheck}
            tone="blue"
          />
          <SnapshotTile
            label="Absent Today"
            value={todaySnapshot.absentToday}
            chip={`${todaySnapshot.rates.absent}%`}
            Icon={UserX}
            tone="red"
          />
          <SnapshotTile
            label="On Leave Today"
            value={todaySnapshot.onLeaveToday}
            chip={`${todaySnapshot.rates.onLeave}%`}
            Icon={Plane}
            tone="orange"
          />
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-1">
            <UserCheck size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Present</span>
          </div>
          <p className="text-2xl font-bold text-[var(--foreground)]">{summary.present}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-red-500 dark:text-red-400 mb-1">
            <UserX size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Absent</span>
          </div>
          <p className="text-2xl font-bold text-[var(--foreground)]">{summary.absent}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-amber-500 dark:text-amber-400 mb-1">
            <CalendarDays size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Half Day</span>
          </div>
          <p className="text-2xl font-bold text-[var(--foreground)]">{summary.halfDay}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-rose-500 dark:text-rose-400 mb-1">
            <AlarmClock size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Late</span>
          </div>
          <p className="text-2xl font-bold text-[var(--foreground)]">{summary.late || 0}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-blue-500 dark:text-blue-400 mb-1">
            <Clock size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Total Hours</span>
          </div>
          <p className="text-2xl font-bold text-[var(--foreground)]">{formatHours(summary.totalHours)}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-purple-500 dark:text-purple-400 mb-1">
            <Timer size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Overtime</span>
          </div>
          <p className="text-2xl font-bold text-[var(--foreground)]">{formatHours(totalOvertimeRounded)}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 text-[var(--gray-500)] mb-1">
            <Hourglass size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Office Hrs</span>
          </div>
          <p className="text-lg font-bold text-[var(--foreground)]">10 AM – 7 PM</p>
          <p className="text-xs text-[var(--gray-500)]">{OFFICE_HOURS}h / day</p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto card">
        <table className="w-full min-w-max text-sm whitespace-nowrap">
          <thead>
            <tr className="border-b border-[var(--card-border)] bg-[var(--background)]/50">
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Date</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Day</th>
              {isAdmin && <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">User</th>}
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Check In</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Check Out</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Working Hours</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Overtime</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Late</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Status</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Remarks</th>
              {isAdmin && <th className="px-4 py-3 text-right font-medium text-[var(--gray-500)] whitespace-nowrap">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {records.map(r => {
              const overtime = getOvertime(r.totalHours)
              return (
                <tr key={r.id} className="border-b border-[var(--table-border)] last:border-0">
                  <td className="px-4 py-3 font-medium text-[var(--foreground)]">{formatDate(r.date)}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)]">{formatDayName(r.date)}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <UserAvatar name={r.user?.name} src={r.user?.profilePicture} />
                        <span className="font-medium text-[var(--foreground)]">{r.user?.name || '—'}</span>
                      </div>
                    </td>
                  )}
                  <td className="px-4 py-3 text-[var(--gray-500)] tabular-nums">{formatTime(r.checkIn)}</td>
                  <td className="px-4 py-3 text-[var(--gray-500)] tabular-nums">{formatTime(r.checkOut)}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {r.totalHours ? (
                      <span className={r.totalHours >= OFFICE_HOURS ? 'text-green-600 dark:text-green-400 font-medium' : 'text-[var(--gray-500)]'}>
                        {formatHours(r.totalHours)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {overtime > 0 ? (
                      <span className="text-purple-600 dark:text-purple-400 font-medium">+{formatHours(overtime)}</span>
                    ) : (
                      <span className="text-[var(--gray-500)]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {r.isLate ? (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-rose-50 text-rose-600 dark:bg-rose-900/50 dark:text-rose-300">Late</span>
                    ) : (
                      <span className="text-[var(--gray-500)]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[r.status] || 'bg-[var(--background)] text-[var(--gray-500)] dark:bg-[var(--card-bg)] dark:text-[var(--gray-500)]'}`}>
                      {r.status === 'HALF_DAY' ? 'Half Day' : r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--gray-500)] max-w-[200px] truncate" title={r.notes || ''}>
                    {r.notes || '—'}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(r)} className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--background)] dark:hover:bg-[var(--card-bg)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
                        <Pencil size={14} />
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
            {records.length === 0 && (
              <tr><td colSpan={colCount} className="px-4 py-8 text-center text-[var(--gray-500)]">No attendance records for this month</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Edit Modal */}
      {editRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[var(--foreground)]">
                Edit Attendance — {editRecord.user?.name}
              </h3>
              <button onClick={() => setEditRecord(null)} className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-[var(--gray-500)] mb-4">{formatDate(editRecord.date)} ({formatDayName(editRecord.date)})</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Check In</label>
                <input
                  type="datetime-local"
                  value={editForm.checkIn}
                  onChange={e => setEditForm(f => ({ ...f, checkIn: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Check Out</label>
                <input
                  type="datetime-local"
                  value={editForm.checkOut}
                  onChange={e => setEditForm(f => ({ ...f, checkOut: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="HOLIDAY">Holiday</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Notes</label>
                <input
                  value={editForm.notes}
                  onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="e.g. Power outage, corrected time"
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setEditRecord(null)}
                className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                disabled={editSaving}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white dark:text-[var(--foreground)] hover:bg-[var(--card-bg)] dark:hover:bg-[var(--gray-100)] disabled:opacity-50"
              >
                <Check size={14} />
                {editSaving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
