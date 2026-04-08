'use client'

import { useState, useEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'

const DEFAULT_PIPELINE_OPTIONS = [
  { value: 'sales', label: 'Sales' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'email', label: 'Email' },
  { value: 'chats', label: 'Chats' },
  { value: 'operational', label: 'Operational' },
]

const DEFAULT_RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 Days' },
  { value: '15d', label: 'Last 15 Days' },
  { value: '30d', label: 'Last 30 Days' },
]

function Dropdown({ value, options, onChange }) {
  const [open, setOpen] = useState(false)
  const current = options.find(o => o.value === value) || options[0]
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-2.5 py-1 text-xs text-[var(--foreground)] hover:bg-[var(--background)]"
      >
        <span>{current?.label}</span>
        <ChevronDown size={12} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-1 w-40 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] py-1 shadow-lg">
            {options.map(o => (
              <button
                key={o.value}
                onClick={() => { onChange(o.value); setOpen(false) }}
                className={`block w-full px-3 py-1.5 text-left text-xs ${value === o.value ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'text-[var(--foreground)]'} hover:bg-[var(--background)]`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default function StageCardWithFilters({
  title,
  pipelineOptions = DEFAULT_PIPELINE_OPTIONS,
  rangeOptions = DEFAULT_RANGE_OPTIONS,
  defaultPipeline,
  defaultRange,
  onFilterChange,
  children,
}) {
  const [pipeline, setPipeline] = useState(defaultPipeline ?? pipelineOptions[0]?.value)
  const [range, setRange] = useState(defaultRange ?? rangeOptions[2]?.value)

  // Hold the latest onFilterChange in a ref so the effect below doesn't
  // re-fire just because the parent passes a new inline function on every render.
  const onFilterChangeRef = useRef(onFilterChange)
  useEffect(() => {
    onFilterChangeRef.current = onFilterChange
  })

  useEffect(() => {
    onFilterChangeRef.current?.({ pipeline, range })
  }, [pipeline, range])

  return (
    <div className="card card-body">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3>
        <div className="flex items-center gap-2">
          <Dropdown value={pipeline} options={pipelineOptions} onChange={setPipeline} />
          <Dropdown value={range} options={rangeOptions} onChange={setRange} />
        </div>
      </div>
      <div>{children}</div>
    </div>
  )
}
