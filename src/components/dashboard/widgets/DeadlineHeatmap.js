'use client'

// Simple Tailwind heatmap of upcoming task + filing deadlines. Built as a grid
// of day cells rather than pulling in a heatmap library — no chart-lib precedent
// in the project to match, and a hand-rolled grid keeps the bundle lean.
//
// days: [{ date: 'YYYY-MM-DD', taskCount, filingCount, overdueCount }]
// today: 'YYYY-MM-DD' marker
function cellTint(total, overdue) {
  if (total === 0) return 'bg-slate-50 dark:bg-slate-800/40 text-slate-300'
  if (overdue > 0) return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 font-semibold'
  if (total >= 6) return 'bg-indigo-200 text-indigo-900 dark:bg-indigo-900/50 dark:text-indigo-200 font-semibold'
  if (total >= 3) return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300'
  return 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400'
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export default function DeadlineHeatmap({ days = [], today, title = 'Deadline heatmap' }) {
  // Layout: group days into weeks (Mon-start) for a calendar-like grid.
  // Skip leading slots so the first column always starts on Monday.
  if (days.length === 0) {
    return (
      <div className="card card-body">
        <h3 className="mb-3 text-sm font-bold text-[var(--foreground)]">{title}</h3>
        <p className="text-sm text-[var(--gray-500)]">No upcoming deadlines.</p>
      </div>
    )
  }
  // Group: array of weeks, each is array of 7 day-objects (some null for padding).
  const first = new Date(days[0].date + 'T00:00:00')
  const firstWeekday = (first.getDay() + 6) % 7 // 0 = Mon
  const padded = [...Array(firstWeekday).fill(null), ...days]
  const weeks = []
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7))

  return (
    <div className="card card-body">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3>
        <div className="flex items-center gap-3 text-[10px] text-[var(--gray-500)]">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-indigo-100" /> Tasks + filings</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-red-200" /> Overdue</span>
        </div>
      </div>
      <div className="flex gap-1.5">
        {/* Weekday labels column */}
        <div className="mt-5 flex flex-col gap-1.5">
          {WEEKDAYS.map((w, i) => (
            <div key={i} className="flex h-7 items-center text-[10px] text-[var(--gray-500)]">{w}</div>
          ))}
        </div>
        {/* Day grid */}
        <div className="flex gap-1.5 overflow-x-auto pb-2">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1.5">
              {/* Month label for the first day of the week if it's a new month */}
              <div className="h-4 text-center text-[10px] font-medium text-[var(--gray-500)]">
                {week.find(d => d && new Date(d.date + 'T00:00:00').getDate() <= 7)
                  ? new Date((week.find(Boolean)).date + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short' })
                  : ''}
              </div>
              {week.map((d, di) => {
                if (!d) return <div key={di} className="h-7 w-7" />
                const total = d.taskCount + d.filingCount
                const isToday = d.date === today
                const label = `${d.date}: ${d.filingCount} filing(s), ${d.taskCount} task(s)${d.overdueCount ? `, ${d.overdueCount} overdue` : ''}`
                return (
                  <div
                    key={di}
                    title={label}
                    className={`flex h-7 w-7 items-center justify-center rounded text-[10px] tabular-nums ${cellTint(total, d.overdueCount)} ${isToday ? 'ring-2 ring-[var(--primary)] ring-offset-1' : ''}`}
                  >
                    {total > 0 ? total : ''}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
