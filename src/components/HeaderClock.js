'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { getHolidaysForMonth } from '@/lib/indianHolidays'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const STATUS_DOT_COLORS = {
  ASSIGNED: '#2F80ED',
  PROCESSING: '#f9b801',
  COMPLETED: '#1ABE17',
  ON_HOLD: '#FFA201',
  REVISION: '#EF1E1E',
}

const STATUS_BADGE_CLASSES = {
  ASSIGNED: 'badge-info',
  PROCESSING: 'badge-warning',
  COMPLETED: 'badge-success',
  ON_HOLD: 'badge-secondary',
  REVISION: 'badge-danger',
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

  const holidayMap = getHolidaysForMonth(viewYear, viewMonth)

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

  const monthHolidays = Object.entries(holidayMap)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([day, h]) => ({ day: Number(day), ...h }))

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
          <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--foreground)' }}>&nbsp;</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5" style={{ color: 'var(--menu-text)' }}>
          <Calendar size={16} />
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex items-center gap-2" ref={calRef}>
      {/* Clock */}
      <div className="hidden sm:flex items-center select-none">
        <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--foreground)' }}>
          {formatTime(now)}
        </span>
      </div>

      {/* Calendar toggle */}
      <button
        onClick={toggleCalendar}
        className="relative flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors"
        style={{ color: 'var(--menu-text)' }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
        onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' }}
        title={formatDateFull(now)}
      >
        <Calendar size={16} />
        <span className="hidden md:inline text-xs tabular-nums font-medium">
          {formatDateFull(now)}
        </span>
        {upcomingCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white" style={{ background: 'var(--danger)' }}>
            {upcomingCount > 99 ? '99+' : upcomingCount}
          </span>
        )}
      </button>

      {/* Calendar dropdown */}
      {showCalendar && (
        <div className="absolute left-0 top-full mt-2 dropdown-menu p-3 z-50" style={{ width: selectedDay ? '400px' : '272px', maxWidth: 'calc(100vw - 1rem)' }}>
          <div className="flex gap-3">
            {/* Calendar grid */}
            <div className="flex-shrink-0" style={{ width: '248px' }}>
              {/* Month/Year header */}
              <div className="flex items-center justify-between mb-2">
                <button
                  onClick={prevMonth}
                  className="rounded-md p-1 transition-colors"
                  style={{ color: 'var(--menu-text)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' }}
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                  {MONTHS[viewMonth]} {viewYear}
                </span>
                <button
                  onClick={nextMonth}
                  className="rounded-md p-1 transition-colors"
                  style={{ color: 'var(--menu-text)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 mb-1">
                {DAYS.map(d => (
                  <div key={d} className="text-center text-[10px] font-medium py-1" style={{ color: 'var(--gray-500)' }}>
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
                    ? att.status === 'PRESENT' ? '0 0 0 2px var(--success)'
                      : att.status === 'HALF_DAY' ? '0 0 0 2px var(--warning)'
                      : att.status === 'ABSENT' ? '0 0 0 2px var(--danger)'
                      : 'none'
                    : 'none'

                  return (
                    <div key={i} className="flex flex-col items-center justify-center h-9">
                      {day && (
                        <button
                          onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                          title={holiday ? holiday.name : att ? `Attendance: ${att.status}` : undefined}
                          className="relative flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium transition-colors"
                          style={{
                            boxShadow: attRing,
                            color: isSelected
                              ? 'var(--foreground)'
                              : isToday
                                ? '#fff'
                                : (holiday || isSunday)
                                  ? 'var(--danger)'
                                  : 'var(--foreground)',
                            background: isSelected
                              ? 'var(--gray-100)'
                              : isToday
                                ? 'var(--primary)'
                                : undefined,
                          }}
                          onMouseEnter={e => { if (!isToday && !isSelected) e.currentTarget.style.background = 'var(--primary-light)' }}
                          onMouseLeave={e => { if (!isToday && !isSelected) e.currentTarget.style.background = '' }}
                        >
                          {day}
                        </button>
                      )}
                      {(hasDeadline || holiday) && (
                        <div className="flex gap-0.5 mt-0.5">
                          {holiday && (
                            <span className="block w-1 h-1 rounded-full" style={{ background: holiday.type === 'gazetted' ? 'var(--danger)' : 'var(--secondary)' }} />
                          )}
                          {dayTasks.slice(0, holiday ? 2 : 3).map((t, idx) => (
                            <span
                              key={idx}
                              className="block w-1 h-1 rounded-full"
                              style={{ background: hasOverdue && t.status !== 'COMPLETED' ? 'var(--danger)' : (STATUS_DOT_COLORS[t.status] || 'var(--gray-300)') }}
                            />
                          ))}
                          {dayTasks.length > (holiday ? 2 : 3) && (
                            <span className="block w-1 h-1 rounded-full" style={{ background: 'var(--gray-300)' }} />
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
                  className="btn btn-outline btn-sm mt-2 w-full"
                >
                  Today
                </button>
              )}

              {/* Holidays list */}
              {monthHolidays.length > 0 && (
                <div className="mt-3 pt-2" style={{ borderTop: '1px solid var(--sidebar-border)' }}>
                  <p className="section-label" style={{ padding: '0 0 6px' }}>Holidays</p>
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {monthHolidays.map(h => (
                      <div key={h.day} className="flex items-start gap-2">
                        <span className="mt-0.5 block w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: h.type === 'gazetted' ? 'var(--danger)' : 'var(--secondary)' }} />
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-[10px] font-semibold flex-shrink-0" style={{ color: 'var(--gray-500)' }}>{pad(h.day)}</span>
                          <span className="text-[10px] truncate" style={{ color: 'var(--foreground)' }}>{h.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Legend */}
              <div className="mt-3 pt-2" style={{ borderTop: '1px solid var(--sidebar-border)' }}>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <div className="flex items-center gap-1">
                    <span className="block w-2.5 h-2.5 rounded-full" style={{ boxShadow: '0 0 0 2px var(--success)' }} />
                    <span className="text-[9px]" style={{ color: 'var(--gray-500)' }}>Present</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="block w-2.5 h-2.5 rounded-full" style={{ boxShadow: '0 0 0 2px var(--warning)' }} />
                    <span className="text-[9px]" style={{ color: 'var(--gray-500)' }}>Half Day</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="block w-2.5 h-2.5 rounded-full" style={{ boxShadow: '0 0 0 2px var(--danger)' }} />
                    <span className="text-[9px]" style={{ color: 'var(--gray-500)' }}>Absent</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Side panel */}
            {selectedDay && (
              <div className="flex-shrink-0 w-[120px] pl-3 overflow-hidden" style={{ borderLeft: '1px solid var(--sidebar-border)' }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-semibold" style={{ color: 'var(--gray-500)' }}>
                    {pad(selectedDay)}/{pad(viewMonth + 1)}
                  </span>
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="rounded-md p-0.5 transition-colors"
                    style={{ color: 'var(--gray-500)' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--gray-500)' }}
                  >
                    <X size={12} />
                  </button>
                </div>

                {/* Holiday */}
                {selectedHoliday && (
                  <div className="mb-2 pb-2" style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                    <div className="flex items-start gap-1.5">
                      <span className="mt-0.5 block w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: selectedHoliday.type === 'gazetted' ? 'var(--danger)' : 'var(--secondary)' }} />
                      <div>
                        <p className="text-[10px] font-medium leading-tight" style={{ color: 'var(--danger)' }}>{selectedHoliday.name}</p>
                        <p className="text-[8px] capitalize" style={{ color: 'var(--gray-500)' }}>{selectedHoliday.type}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Attendance */}
                {selectedAttendance && (
                  <div className="mb-2 pb-2" style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                    <p className="text-[10px] font-semibold mb-1" style={{ color: 'var(--gray-500)' }}>Attendance</p>
                    <span className={`badge text-[8px] mb-1 ${
                      selectedAttendance.status === 'PRESENT' ? 'badge-success'
                        : selectedAttendance.status === 'HALF_DAY' ? 'badge-warning'
                        : 'badge-danger'
                    }`}>
                      {selectedAttendance.status === 'HALF_DAY' ? 'Half Day' : selectedAttendance.status}
                    </span>
                    {selectedAttendance.checkIn && (
                      <p className="text-[9px]" style={{ color: 'var(--gray-500)' }}>
                        In: {new Date(selectedAttendance.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </p>
                    )}
                    {selectedAttendance.checkOut && (
                      <p className="text-[9px]" style={{ color: 'var(--gray-500)' }}>
                        Out: {new Date(selectedAttendance.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </p>
                    )}
                    {selectedAttendance.totalHours && (
                      <p className="text-[9px]" style={{ color: 'var(--gray-500)' }}>{selectedAttendance.totalHours.toFixed(1)}h</p>
                    )}
                  </div>
                )}

                {/* Tasks */}
                {selectedTasks.length === 0 && !selectedHoliday && !selectedAttendance ? (
                  <p className="text-[10px]" style={{ color: 'var(--gray-500)' }}>No data</p>
                ) : selectedTasks.length > 0 && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {selectedTasks.map(t => (
                      <div key={t.id} className="space-y-0.5">
                        <p className="text-[10px] font-medium truncate" style={{ color: 'var(--foreground)' }} title={t.client?.clientName}>
                          {t.client?.clientName}
                        </p>
                        <p className="text-[9px] truncate" style={{ color: 'var(--gray-500)' }} title={t.category}>
                          {t.category}
                        </p>
                        <span className={`badge text-[8px] ${STATUS_BADGE_CLASSES[t.status] || 'badge-info'}`}>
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
