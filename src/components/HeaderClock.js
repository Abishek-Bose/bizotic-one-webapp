'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { getHolidaysForMonth } from '@/lib/indianHolidays'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const STATUS_DOT_COLORS = {
  ASSIGNED: 'bg-blue-500',
  PROCESSING: 'bg-yellow-500',
  COMPLETED: 'bg-green-500',
  ON_HOLD: 'bg-orange-500',
  REVISION: 'bg-red-500',
}

const STATUS_BADGE_COLORS = {
  ASSIGNED: 'bg-blue-50 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
  PROCESSING: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300',
  COMPLETED: 'bg-green-50 text-green-700 dark:bg-green-900/50 dark:text-green-300',
  ON_HOLD: 'bg-orange-50 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300',
  REVISION: 'bg-red-50 text-red-600 dark:bg-red-900/50 dark:text-red-300',
}

function pad(n) { return String(n).padStart(2, '0') }

function formatTime(d) {
  let h = d.getHours()
  const m = pad(d.getMinutes())
  const s = pad(d.getSeconds())
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${h}:${m}:${s} ${ampm}`
}

function formatDateFull(d) {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay()
}

export default function HeaderClock() {
  const [mounted, setMounted] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [showCalendar, setShowCalendar] = useState(false)
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth())
  const [tasks, setTasks] = useState([])
  const [attendance, setAttendance] = useState([])
  const [selectedDay, setSelectedDay] = useState(null)
  const calRef = useRef(null)

  useEffect(() => {
    setMounted(true)
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch('/api/tasks?limit=200')
      const data = await res.json()
      setTasks(data.tasks || [])
    } catch { /* ignore */ }
  }, [])

  const fetchAttendance = useCallback(async (m, y) => {
    try {
      const res = await fetch(`/api/attendance?month=${m + 1}&year=${y}&limit=31`)
      const data = await res.json()
      setAttendance(data.records || [])
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    if (showCalendar) {
      fetchTasks()
      fetchAttendance(viewMonth, viewYear)
    }
  }, [showCalendar, fetchTasks, fetchAttendance, viewMonth, viewYear])

  useEffect(() => {
    function handleClick(e) {
      if (calRef.current && !calRef.current.contains(e.target)) {
        setShowCalendar(false)
        setSelectedDay(null)
      }
    }
    if (showCalendar) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showCalendar])

  function toggleCalendar() {
    if (!showCalendar) {
      setViewYear(now.getFullYear())
      setViewMonth(now.getMonth())
      setSelectedDay(null)
    }
    setShowCalendar(v => !v)
  }

  function prevMonth() {
    setSelectedDay(null)
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
  }

  function nextMonth() {
    setSelectedDay(null)
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
  }

  // Build deadline map
  const deadlineMap = {}
  tasks.forEach(t => {
    if (!t.deadline) return
    const d = new Date(t.deadline)
    if (d.getFullYear() === viewYear && d.getMonth() === viewMonth) {
      const day = d.getDate()
      if (!deadlineMap[day]) deadlineMap[day] = []
      deadlineMap[day].push(t)
    }
  })

  // Get holidays for the viewed month
  const holidayMap = getHolidaysForMonth(viewYear, viewMonth)

  // Build attendance map
  const attendanceMap = {}
  attendance.forEach(a => {
    const d = new Date(a.date)
    attendanceMap[d.getDate()] = a
  })

  const daysInMonth = getDaysInMonth(viewYear, viewMonth)
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth)
  const today = now.getDate()
  const isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth()

  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  const selectedTasks = selectedDay ? (deadlineMap[selectedDay] || []) : []
  const selectedHoliday = selectedDay ? (holidayMap[selectedDay] || null) : null
  const selectedAttendance = selectedDay ? (attendanceMap[selectedDay] || null) : null

  // Holidays this month (for the list below calendar)
  const monthHolidays = Object.entries(holidayMap)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([day, h]) => ({ day: Number(day), ...h }))

  // Upcoming deadline count
  const upcomingCount = tasks.filter(t => {
    if (!t.deadline || t.status === 'COMPLETED') return false
    const d = new Date(t.deadline)
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    return d >= todayStart
  }).length

  if (!mounted) {
    return (
      <div className="relative flex items-center gap-2">
        <div className="hidden sm:flex items-center select-none">
          <span className="text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">&nbsp;</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-zinc-500 dark:text-zinc-400">
          <Calendar size={16} />
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex items-center gap-2" ref={calRef}>
      {/* Clock */}
      <div className="hidden sm:flex items-center select-none">
        <span className="text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
          {formatTime(now)}
        </span>
      </div>

      {/* Calendar toggle */}
      <button
        onClick={toggleCalendar}
        className="relative flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors"
        title={formatDateFull(now)}
      >
        <Calendar size={16} />
        <span className="hidden md:inline text-xs tabular-nums font-medium text-zinc-600 dark:text-zinc-400">
          {formatDateFull(now)}
        </span>
        {upcomingCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {upcomingCount > 99 ? '99+' : upcomingCount}
          </span>
        )}
      </button>

      {/* Calendar dropdown */}
      {showCalendar && (
        <div className="absolute left-0 top-full mt-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg z-50 p-3" style={{ width: selectedDay ? '400px' : '272px' }}>
          <div className="flex gap-3">
            {/* Calendar grid */}
            <div className="flex-shrink-0" style={{ width: '248px' }}>
              {/* Month/Year header */}
              <div className="flex items-center justify-between mb-2">
                <button onClick={prevMonth} className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  {MONTHS[viewMonth]} {viewYear}
                </span>
                <button onClick={nextMonth} className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 mb-1">
                {DAYS.map(d => (
                  <div key={d} className="text-center text-[10px] font-medium text-zinc-400 dark:text-zinc-500 py-1">
                    {d}
                  </div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7">
                {cells.map((day, i) => {
                  const dayTasks = day ? (deadlineMap[day] || []) : []
                  const hasDeadline = dayTasks.length > 0
                  const holiday = day ? holidayMap[day] : null
                  const isToday = isCurrentMonth && day === today
                  const isSelected = day === selectedDay
                  const isSunday = day && new Date(viewYear, viewMonth, day).getDay() === 0
                  const isPast = day && !isToday && (
                    viewYear < now.getFullYear() ||
                    (viewYear === now.getFullYear() && viewMonth < now.getMonth()) ||
                    (isCurrentMonth && day < today)
                  )
                  const hasOverdue = hasDeadline && isPast && dayTasks.some(t => t.status !== 'COMPLETED')
                  const att = day ? attendanceMap[day] : null
                  const attRing = att
                    ? att.status === 'PRESENT' ? 'ring-2 ring-green-400 dark:ring-green-500'
                      : att.status === 'HALF_DAY' ? 'ring-2 ring-amber-400 dark:ring-amber-500'
                      : att.status === 'ABSENT' ? 'ring-2 ring-red-300 dark:ring-red-500'
                      : ''
                    : ''

                  return (
                    <div key={i} className="flex flex-col items-center justify-center h-9">
                      {day && (
                        <button
                          onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                          title={holiday ? holiday.name : att ? `Attendance: ${att.status}` : undefined}
                          className={`relative flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium transition-colors ${attRing}
                            ${isSelected
                              ? 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100'
                              : isToday
                                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                : holiday || isSunday
                                  ? 'text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30'
                                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                        >
                          {day}
                        </button>
                      )}
                      {/* Dots row: holiday dot + deadline dots */}
                      {(hasDeadline || holiday) && (
                        <div className="flex gap-0.5 mt-0.5">
                          {holiday && (
                            <span className={`block w-1 h-1 rounded-full ${holiday.type === 'gazetted' ? 'bg-red-500' : 'bg-orange-400'}`} />
                          )}
                          {dayTasks.slice(0, holiday ? 2 : 3).map((t, idx) => (
                            <span
                              key={idx}
                              className={`block w-1 h-1 rounded-full ${hasOverdue && t.status !== 'COMPLETED' ? 'bg-red-500' : STATUS_DOT_COLORS[t.status] || 'bg-zinc-400'}`}
                            />
                          ))}
                          {dayTasks.length > (holiday ? 2 : 3) && (
                            <span className="block w-1 h-1 rounded-full bg-zinc-400" />
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Today button */}
              {!isCurrentMonth && (
                <button
                  onClick={() => { setViewYear(now.getFullYear()); setViewMonth(now.getMonth()); setSelectedDay(null) }}
                  className="mt-2 w-full rounded-lg bg-zinc-100 dark:bg-zinc-800 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                >
                  Today
                </button>
              )}

              {/* Holidays list for this month */}
              {monthHolidays.length > 0 && (
                <div className="mt-3 border-t border-zinc-200 dark:border-zinc-700 pt-2">
                  <p className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5 uppercase tracking-wider">Holidays</p>
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {monthHolidays.map(h => (
                      <div key={h.day} className="flex items-start gap-2">
                        <span className={`mt-0.5 block w-1.5 h-1.5 rounded-full flex-shrink-0 ${h.type === 'gazetted' ? 'bg-red-500' : 'bg-orange-400'}`} />
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-[10px] font-semibold text-zinc-600 dark:text-zinc-400 flex-shrink-0">{pad(h.day)}</span>
                          <span className="text-[10px] text-zinc-700 dark:text-zinc-300 truncate">{h.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Legend */}
              <div className="mt-3 border-t border-zinc-200 dark:border-zinc-700 pt-2">
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <div className="flex items-center gap-1">
                    <span className="block w-2.5 h-2.5 rounded-full ring-2 ring-green-400" />
                    <span className="text-[9px] text-zinc-500 dark:text-zinc-400">Present</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="block w-2.5 h-2.5 rounded-full ring-2 ring-amber-400" />
                    <span className="text-[9px] text-zinc-500 dark:text-zinc-400">Half Day</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="block w-2.5 h-2.5 rounded-full ring-2 ring-red-300" />
                    <span className="text-[9px] text-zinc-500 dark:text-zinc-400">Absent</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Side panel (shown when a day is selected) */}
            {selectedDay && (
              <div className="flex-shrink-0 w-[120px] border-l border-zinc-200 dark:border-zinc-700 pl-3 overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                    {pad(selectedDay)}/{pad(viewMonth + 1)}
                  </span>
                  <button onClick={() => setSelectedDay(null)} className="rounded p-0.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400">
                    <X size={12} />
                  </button>
                </div>

                {/* Holiday for this day */}
                {selectedHoliday && (
                  <div className="mb-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-start gap-1.5">
                      <span className={`mt-0.5 block w-1.5 h-1.5 rounded-full flex-shrink-0 ${selectedHoliday.type === 'gazetted' ? 'bg-red-500' : 'bg-orange-400'}`} />
                      <div>
                        <p className="text-[10px] font-medium text-red-600 dark:text-red-400 leading-tight">{selectedHoliday.name}</p>
                        <p className="text-[8px] text-zinc-400 dark:text-zinc-500 capitalize">{selectedHoliday.type}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Attendance for this day */}
                {selectedAttendance && (
                  <div className="mb-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
                    <p className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1">Attendance</p>
                    <span className={`inline-block rounded-full px-1.5 py-0.5 text-[8px] font-medium mb-1
                      ${selectedAttendance.status === 'PRESENT' ? 'bg-green-50 text-green-700 dark:bg-green-900/50 dark:text-green-300'
                        : selectedAttendance.status === 'HALF_DAY' ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                        : 'bg-red-50 text-red-600 dark:bg-red-900/50 dark:text-red-300'}`}>
                      {selectedAttendance.status === 'HALF_DAY' ? 'Half Day' : selectedAttendance.status}
                    </span>
                    {selectedAttendance.checkIn && (
                      <p className="text-[9px] text-zinc-500 dark:text-zinc-400">
                        In: {new Date(selectedAttendance.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </p>
                    )}
                    {selectedAttendance.checkOut && (
                      <p className="text-[9px] text-zinc-500 dark:text-zinc-400">
                        Out: {new Date(selectedAttendance.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </p>
                    )}
                    {selectedAttendance.totalHours && (
                      <p className="text-[9px] text-zinc-500 dark:text-zinc-400">{selectedAttendance.totalHours.toFixed(1)}h</p>
                    )}
                  </div>
                )}

                {/* Tasks for this day */}
                {selectedTasks.length === 0 && !selectedHoliday && !selectedAttendance ? (
                  <p className="text-[10px] text-zinc-400 dark:text-zinc-500">No data</p>
                ) : selectedTasks.length > 0 && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {selectedTasks.map(t => (
                      <div key={t.id} className="space-y-0.5">
                        <p className="text-[10px] font-medium text-zinc-800 dark:text-zinc-200 truncate" title={t.client?.clientName}>
                          {t.client?.clientName}
                        </p>
                        <p className="text-[9px] text-zinc-500 dark:text-zinc-400 truncate" title={t.category}>
                          {t.category}
                        </p>
                        <span className={`inline-block rounded-full px-1.5 py-0.5 text-[8px] font-medium ${STATUS_BADGE_COLORS[t.status] || ''}`}>
                          {t.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
