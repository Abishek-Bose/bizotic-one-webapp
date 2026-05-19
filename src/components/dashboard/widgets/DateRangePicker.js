'use client'

import { useState, useRef, useEffect, useId } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import DateInput from '@/components/DateInput'

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

function toIso(d) {
  return new Date(d).toISOString().slice(0, 10)
}

export default function DateRangePicker({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const fieldId = useId()
  const [from, setFrom] = useState(value?.from || toIso(Date.now() - 7 * 86400000))
  const [to, setTo] = useState(value?.to || toIso(Date.now()))
  const popoverRef = useRef(null)

  useEffect(() => {
    if (value?.from) setFrom(value.from)
    if (value?.to) setTo(value.to)
  }, [value])

  useEffect(() => {
    function handleClick(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  function step(direction) {
    const fromMs = new Date(from).getTime()
    const toMs = new Date(to).getTime()
    const span = toMs - fromMs
    const newFrom = new Date(fromMs + direction * (span + 86400000))
    const newTo = new Date(toMs + direction * (span + 86400000))
    const next = { from: toIso(newFrom), to: toIso(newTo) }
    setFrom(next.from)
    setTo(next.to)
    onChange?.(next)
  }

  function apply() {
    onChange?.({ from, to })
    setOpen(false)
  }

  return (
    <div className="relative" ref={popoverRef}>
      <div className="flex items-center gap-1 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-1 py-1 text-sm">
        <button
          onClick={() => step(-1)}
          className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]"
          aria-label="Previous range"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-2 px-2 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--background)] rounded"
        >
          <Calendar size={13} />
          <span>{formatDate(from)} – {formatDate(to)}</span>
        </button>
        <button
          onClick={() => step(1)}
          className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]"
          aria-label="Next range"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-30 w-72 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-3 shadow-lg">
          <div className="space-y-2">
            <div>
              <label htmlFor={`${fieldId}-from`} className="text-xs font-medium text-[var(--gray-500)]">From</label>
              <DateInput id={`${fieldId}-from`}
                value={from}
                onChange={e => setFrom(e.target.value)}
                className="form-input mt-1 w-full text-sm"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-to`} className="text-xs font-medium text-[var(--gray-500)]">To</label>
              <DateInput id={`${fieldId}-to`}
                value={to}
                onChange={e => setTo(e.target.value)}
                className="form-input mt-1 w-full text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg bg-[var(--background)] px-3 py-1.5 text-xs font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
              >
                Cancel
              </button>
              <button onClick={apply} className="btn btn-primary text-xs px-3 py-1.5">
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
