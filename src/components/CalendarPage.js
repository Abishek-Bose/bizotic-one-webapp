'use client'

import { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock } from 'lucide-react'
import { getHolidaysForMonth } from '@/lib/indianHolidays'

const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const STATUS_COLORS = {
  ASSIGNED: 'var(--info)',
  PROCESSING: 'var(--warning)',
  COMPLETED: 'var(--success)',
  ON_HOLD: 'var(--secondary)',
  REVISION: 'var(--danger)',
}

const STATUS_BG = {
  ASSIGNED: 'var(--info-light)',
  PROCESSING: 'var(--warning-light)',
  COMPLETED: 'var(--success-light)',
  ON_HOLD: 'var(--secondary-light)',
  REVISION: 'var(--danger-light)',
}

function getDaysInMonth(y, m) { return new Date(y, m + 1, 0).getDate() }
function getFirstDay(y, m) { return new Date(y, m, 1).getDay() }

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function CalendarPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [view, setView] = useState('month') // month | week | day
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch('/api/tasks?limit=500')
      const data = await res.json()
      setTasks(data.tasks || [])
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const holidays = getHolidaysForMonth(year, month)

  // Build task map by day
  const taskMap = {}
  tasks.forEach(t => {
    if (!t.deadline) return
    const d = new Date(t.deadline)
    if (d.getFullYear() === year && d.getMonth() === month) {
      const day = d.getDate()
      if (!taskMap[day]) taskMap[day] = []
      taskMap[day].push(t)
    }
  })

  // Upcoming tasks (next 30 days)
  const upcoming = tasks
    .filter(t => {
      if (!t.deadline || t.status === 'COMPLETED') return false
      const d = new Date(t.deadline)
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const in30 = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
      return d >= today && d <= in30
    })
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 8)

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }
  function goToday() {
    setYear(now.getFullYear())
    setMonth(now.getMonth())
  }

  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDay(year, month)
  const today = now.getDate()
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth()

  // Build grid cells (6 rows x 7 cols)
  const prevMonthDays = getDaysInMonth(year, month === 0 ? 11 : month - 1)
  const cells = []
  // Previous month trailing days
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({ day: prevMonthDays - i, current: false })
  }
  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, current: true })
  }
  // Next month leading days
  const remaining = 42 - cells.length
  for (let d = 1; d <= remaining; d++) {
    cells.push({ day: d, current: false })
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--heading-color)' }}>Calendar</h1>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Left Sidebar — Upcoming Events */}
        <div className="w-full lg:w-72 flex-shrink-0 space-y-5">
          {/* Upcoming Events */}
          <div className="card card-body">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--heading-color)' }}>
              Upcoming Events
            </h3>
            {upcoming.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--gray-500)' }}>No upcoming deadlines</p>
            ) : (
              <div className="space-y-3">
                {upcoming.map(t => (
                  <div key={t.id} className="flex gap-3">
                    <div
                      className="flex-shrink-0 mt-1"
                      style={{ width: 3, borderRadius: 2, background: STATUS_COLORS[t.status] || 'var(--gray-300)', alignSelf: 'stretch' }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--heading-color)' }}>
                        {t.client?.clientName} — {t.category}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <CalendarIcon size={12} style={{ color: 'var(--gray-400)' }} />
                        <span className="text-xs" style={{ color: 'var(--gray-400)' }}>
                          {formatDate(t.deadline)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Holidays This Month */}
          {Object.keys(holidays).length > 0 && (
            <div className="card card-body">
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--heading-color)' }}>
                Holidays
              </h3>
              <div className="space-y-2">
                {Object.entries(holidays)
                  .sort(([a], [b]) => Number(a) - Number(b))
                  .map(([day, h]) => (
                    <div key={day} className="flex items-center gap-2">
                      <span
                        className="flex-shrink-0"
                        style={{ width: 6, height: 6, borderRadius: '50%', background: h.type === 'gazetted' ? 'var(--danger)' : 'var(--secondary)' }}
                      />
                      <span className="text-xs font-medium" style={{ color: 'var(--gray-500)' }}>{day} {MONTHS[month].slice(0, 3)}</span>
                      <span className="text-xs truncate" style={{ color: 'var(--heading-color)' }}>{h.name}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Right — Calendar Grid */}
        <div className="flex-1 card overflow-hidden">
          {/* Calendar Toolbar */}
          <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid var(--border-color)' }}>
            {/* Left: Today + nav */}
            <div className="flex items-center gap-2">
              <button onClick={goToday} className="btn btn-primary btn-sm">today</button>
              <button
                onClick={prevMonth}
                className="flex items-center justify-center transition-colors"
                style={{ width: 32, height: 32, borderRadius: 6, background: 'var(--primary)', color: '#fff' }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={nextMonth}
                className="flex items-center justify-center transition-colors"
                style={{ width: 32, height: 32, borderRadius: 6, background: 'var(--primary)', color: '#fff' }}
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Center: Month Year */}
            <h2 className="text-lg font-bold" style={{ color: 'var(--heading-color)' }}>
              {MONTHS[month]} {year}
            </h2>

            {/* Right: View toggle */}
            <div className="flex" style={{ border: '1px solid var(--border-color)', borderRadius: 6, overflow: 'hidden' }}>
              {['month', 'week', 'day'].map(v => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className="px-3 py-1.5 text-xs font-medium capitalize transition-colors"
                  style={{
                    background: view === v ? 'var(--primary)' : 'var(--card-bg)',
                    color: view === v ? '#fff' : 'var(--gray-500)',
                    borderRight: v !== 'day' ? '1px solid var(--border-color)' : 'none',
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {/* Month View Grid */}
          {view === 'month' && (
            <div>
              {/* Day headers */}
              <div className="grid grid-cols-7" style={{ background: 'var(--table-header-bg)', borderBottom: '1px solid var(--border-color)' }}>
                {DAYS.map(d => (
                  <div key={d} className="px-3 py-2.5 text-center text-xs font-semibold" style={{ color: 'var(--gray-500)' }}>
                    {d}
                  </div>
                ))}
              </div>

              {/* Day cells — 6 rows */}
              <div className="grid grid-cols-7">
                {cells.map((cell, i) => {
                  const dayTasks = cell.current ? (taskMap[cell.day] || []) : []
                  const holiday = cell.current ? holidays[cell.day] : null
                  const isToday = isCurrentMonth && cell.current && cell.day === today
                  const isFriday = new Date(year, month, cell.current ? cell.day : 1).getDay() === 5

                  return (
                    <div
                      key={i}
                      className="relative"
                      style={{
                        minHeight: 100,
                        borderBottom: '1px solid var(--border-color)',
                        borderRight: (i + 1) % 7 !== 0 ? '1px solid var(--border-color)' : 'none',
                        background: !cell.current ? 'var(--background)' : holiday ? 'var(--warning-light)' : 'var(--card-bg)',
                        opacity: cell.current ? 1 : 0.4,
                      }}
                    >
                      {/* Day number */}
                      <div className="px-2 pt-1.5 pb-1 flex items-center justify-between">
                        <span
                          className="text-xs font-medium"
                          style={{
                            color: isToday ? 'var(--primary)' : isFriday ? 'var(--info)' : !cell.current ? 'var(--gray-300)' : 'var(--heading-color)',
                            fontWeight: isToday ? 700 : 500,
                          }}
                        >
                          {cell.day}
                        </span>
                        {holiday && (
                          <span
                            className="text-[9px] truncate max-w-[80px]"
                            style={{ color: 'var(--danger)' }}
                          >
                            {holiday.name}
                          </span>
                        )}
                      </div>

                      {/* Task events */}
                      <div className="px-1.5 pb-1 space-y-0.5">
                        {dayTasks.slice(0, 3).map(t => (
                          <div
                            key={t.id}
                            className="rounded px-1.5 py-0.5 text-[10px] font-medium truncate cursor-default"
                            style={{
                              background: STATUS_BG[t.status] || 'var(--background)',
                              color: STATUS_COLORS[t.status] || 'var(--gray-500)',
                            }}
                            title={`${t.client?.clientName} — ${t.category} (${t.status})`}
                          >
                            {t.client?.clientName?.split(' ')[0]} — {t.category}
                          </div>
                        ))}
                        {dayTasks.length > 3 && (
                          <div className="text-[10px] px-1.5" style={{ color: 'var(--gray-400)' }}>
                            +{dayTasks.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Week View */}
          {view === 'week' && (
            <WeekView year={year} month={month} tasks={tasks} holidays={holidays} />
          )}

          {/* Day View */}
          {view === 'day' && (
            <DayView year={year} month={month} day={today} tasks={tasks} holidays={holidays} />
          )}
        </div>
      </div>
    </div>
  )
}

function WeekView({ year, month, tasks, holidays }) {
  const now = new Date()
  const startOfWeek = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())

  const weekDays = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek)
    d.setDate(startOfWeek.getDate() + i)
    weekDays.push(d)
  }

  return (
    <div>
      <div className="grid grid-cols-7" style={{ borderBottom: '1px solid var(--border-color)' }}>
        {weekDays.map((d, i) => {
          const isToday = d.toDateString() === now.toDateString()
          return (
            <div
              key={i}
              className="px-3 py-3 text-center"
              style={{
                background: isToday ? 'var(--primary-light)' : 'var(--table-header-bg)',
                borderRight: i < 6 ? '1px solid var(--border-color)' : 'none',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: isToday ? 'var(--primary)' : 'var(--gray-500)' }}>
                {DAYS[d.getDay()]}
              </div>
              <div className="text-lg font-bold mt-0.5" style={{ color: isToday ? 'var(--primary)' : 'var(--heading-color)' }}>
                {d.getDate()}
              </div>
            </div>
          )
        })}
      </div>
      <div className="grid grid-cols-7">
        {weekDays.map((d, i) => {
          const dayTasks = tasks.filter(t => {
            if (!t.deadline) return false
            const td = new Date(t.deadline)
            return td.getFullYear() === d.getFullYear() && td.getMonth() === d.getMonth() && td.getDate() === d.getDate()
          })
          return (
            <div
              key={i}
              className="p-2 space-y-1"
              style={{
                minHeight: 300,
                borderRight: i < 6 ? '1px solid var(--border-color)' : 'none',
              }}
            >
              {dayTasks.map(t => (
                <div
                  key={t.id}
                  className="rounded px-2 py-1.5 text-[11px] font-medium"
                  style={{
                    background: STATUS_BG[t.status],
                    color: STATUS_COLORS[t.status],
                  }}
                >
                  <div className="truncate">{t.client?.clientName}</div>
                  <div className="truncate opacity-80">{t.category}</div>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function DayView({ year, month, day, tasks, holidays }) {
  const targetDate = new Date(year, month, day)
  const dayTasks = tasks.filter(t => {
    if (!t.deadline) return false
    const d = new Date(t.deadline)
    return d.getFullYear() === targetDate.getFullYear() && d.getMonth() === targetDate.getMonth() && d.getDate() === targetDate.getDate()
  })

  return (
    <div className="p-5">
      <h3 className="text-base font-semibold mb-4" style={{ color: 'var(--heading-color)' }}>
        {targetDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      </h3>
      {dayTasks.length === 0 ? (
        <div className="text-center py-16">
          <CalendarIcon size={40} style={{ color: 'var(--gray-100)', margin: '0 auto 12px' }} />
          <p className="text-sm" style={{ color: 'var(--gray-500)' }}>No tasks scheduled for today</p>
        </div>
      ) : (
        <div className="space-y-3">
          {dayTasks.map(t => (
            <div key={t.id} className="flex gap-3 p-3 rounded-md" style={{ background: 'var(--background)' }}>
              <div
                className="flex-shrink-0 mt-0.5"
                style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: STATUS_COLORS[t.status] }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold" style={{ color: 'var(--heading-color)' }}>
                  {t.client?.clientName} — {t.category}
                </p>
                {t.description && (
                  <p className="text-xs mt-1" style={{ color: 'var(--body-color)' }}>{t.description}</p>
                )}
                <div className="flex items-center gap-3 mt-2">
                  <span className="badge" style={{ background: STATUS_BG[t.status], color: STATUS_COLORS[t.status] }}>{t.status}</span>
                  {t.teamLeader && (
                    <span className="text-xs" style={{ color: 'var(--gray-400)' }}>Leader: {t.teamLeader.name}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
