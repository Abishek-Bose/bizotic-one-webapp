'use client'

import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, UserCheck, UserX, Clock, CalendarDays, Timer, Hourglass, AlarmClock, Pencil, X, Check } from 'lucide-react'
import { useToast } from '@/components/Toast'
import { SkeletonTable } from '@/components/Skeleton'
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
        <div className="h-6 w-40 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="flex gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-20 flex-1 rounded-xl bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
          ))}
        </div>
        <SkeletonTable rows={10} cols={8} />
      </div>
    )
  }

  const colCount = isAdmin ? 11 : 9

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Attendance Report</h1>
        <div className="flex flex-wrap items-center gap-3">
          <ExportButton columns={EXPORT_COLUMNS} rows={records} filename={`attendance-${MONTHS[month - 1]}-${year}`} title="Attendance Report" />

          {/* Month navigation */}
          <div className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
            <button onClick={prevMonth} className="p-2 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 min-w-[120px] text-center">
              {MONTHS[month - 1]} {year}
            </span>
            <button onClick={nextMonth} className="p-2 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Admin: User filter */}
          {isAdmin && (
            <select
              value={selectedUser}
              onChange={e => setSelectedUser(e.target.value)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none"
            >
              <option value="">All Users</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-1">
            <UserCheck size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Present</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{summary.present}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center gap-2 text-red-500 dark:text-red-400 mb-1">
            <UserX size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Absent</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{summary.absent}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center gap-2 text-amber-500 dark:text-amber-400 mb-1">
            <CalendarDays size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Half Day</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{summary.halfDay}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center gap-2 text-rose-500 dark:text-rose-400 mb-1">
            <AlarmClock size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Late</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{summary.late || 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center gap-2 text-blue-500 dark:text-blue-400 mb-1">
            <Clock size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Total Hours</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{formatHours(summary.totalHours)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center gap-2 text-purple-500 dark:text-purple-400 mb-1">
            <Timer size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Overtime</span>
          </div>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{formatHours(totalOvertimeRounded)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
            <Hourglass size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Office Hrs</span>
          </div>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">10 AM – 7 PM</p>
          <p className="text-xs text-zinc-400 dark:text-zinc-500">{OFFICE_HOURS}h / day</p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Date</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Day</th>
              {isAdmin && <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">User</th>}
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Check In</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Check Out</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Working Hours</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Overtime</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Late</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
              {isAdmin && <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {records.map(r => {
              const overtime = getOvertime(r.totalHours)
              return (
                <tr key={r.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                  <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{formatDate(r.date)}</td>
                  <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">{formatDayName(r.date)}</td>
                  {isAdmin && <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{r.user?.name}</td>}
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 tabular-nums">{formatTime(r.checkIn)}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 tabular-nums">{formatTime(r.checkOut)}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {r.totalHours ? (
                      <span className={r.totalHours >= OFFICE_HOURS ? 'text-green-600 dark:text-green-400 font-medium' : 'text-zinc-600 dark:text-zinc-400'}>
                        {formatHours(r.totalHours)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {overtime > 0 ? (
                      <span className="text-purple-600 dark:text-purple-400 font-medium">+{formatHours(overtime)}</span>
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-500">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {r.isLate ? (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-rose-50 text-rose-600 dark:bg-rose-900/50 dark:text-rose-300">Late</span>
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-500">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[r.status] || 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                        {r.status === 'HALF_DAY' ? 'Half Day' : r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                      </span>
                      {r.notes && (
                        <span className="text-[10px] text-zinc-400 dark:text-zinc-500 italic truncate max-w-[80px]" title={r.notes}>{r.notes}</span>
                      )}
                    </div>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(r)} className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300">
                        <Pencil size={14} />
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
            {records.length === 0 && (
              <tr><td colSpan={colCount} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No attendance records for this month</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Edit Modal */}
      {editRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Edit Attendance — {editRecord.user?.name}
              </h3>
              <button onClick={() => setEditRecord(null)} className="rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300">
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">{formatDate(editRecord.date)} ({formatDayName(editRecord.date)})</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Check In</label>
                <input
                  type="datetime-local"
                  value={editForm.checkIn}
                  onChange={e => setEditForm(f => ({ ...f, checkIn: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Check Out</label>
                <input
                  type="datetime-local"
                  value={editForm.checkOut}
                  onChange={e => setEditForm(f => ({ ...f, checkOut: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="HOLIDAY">Holiday</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Notes</label>
                <input
                  value={editForm.notes}
                  onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="e.g. Power outage, corrected time"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setEditRecord(null)}
                className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                disabled={editSaving}
                className="flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50"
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
