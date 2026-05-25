'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, Users, ListTodo, UserPlus, Briefcase, Receipt, FileBadge2, Landmark } from 'lucide-react'

const TYPE_ICON = {
  Client: Users,
  Task: ListTodo,
  Lead: UserPlus,
  Deal: Briefcase,
  Invoice: Receipt,
  GSTIN: FileBadge2,
  'Accounting client': Landmark,
}

const TYPE_COLOR = {
  Client: 'text-blue-600 bg-blue-50 dark:bg-blue-950',
  Task: 'text-amber-600 bg-amber-50 dark:bg-amber-950',
  Lead: 'text-green-600 bg-green-50 dark:bg-green-950',
  Deal: 'text-purple-600 bg-purple-50 dark:bg-purple-950',
  Invoice: 'text-rose-600 bg-rose-50 dark:bg-rose-950',
  GSTIN: 'text-teal-600 bg-teal-50 dark:bg-teal-950',
  'Accounting client': 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950',
}

export default function GlobalSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(0)
  const inputRef = useRef(null)
  const router = useRouter()

  // Keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(true)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50)
      setQuery('')
      setResults([])
      setSelected(0)
    }
  }, [open])

  const fetchResults = useCallback(async (q) => {
    if (!q || q.length < 2) { setResults([]); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      setResults(data.results || [])
      setSelected(0)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => fetchResults(query), 250)
    return () => clearTimeout(timer)
  }, [query, fetchResults])

  function handleSelect(result) {
    setOpen(false)
    router.push(result.href)
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelected(s => Math.min(s + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelected(s => Math.max(s - 1, 0))
    } else if (e.key === 'Enter' && results[selected]) {
      handleSelect(results[selected])
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />

      {/* Modal */}
      <div
        className="relative w-full max-w-lg rounded-xl border border-[var(--card-border)] shadow-2xl overflow-hidden"
        style={{ background: 'var(--card-bg)' }}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--card-border)]">
          <Search size={18} className="text-[var(--gray-500)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search clients, tasks, invoices, GSTINs..."
            className="flex-1 bg-transparent text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none"
          />
          <button onClick={() => setOpen(false)} className="text-[var(--gray-500)] hover:text-[var(--foreground)]">
            <X size={16} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[50vh] overflow-y-auto">
          {loading && (
            <div className="px-4 py-6 text-center text-xs text-[var(--gray-500)]">Searching...</div>
          )}
          {!loading && query.length >= 2 && results.length === 0 && (
            <div className="px-4 py-6 text-center text-xs text-[var(--gray-500)]">No results found for "{query}"</div>
          )}
          {!loading && results.length > 0 && (
            <ul className="py-1">
              {results.map((r, i) => {
                const Icon = TYPE_ICON[r.type] || Search
                const colorClass = TYPE_COLOR[r.type] || 'text-[var(--gray-500)] bg-[var(--background)]'
                return (
                  <li key={i}>
                    <button
                      onClick={() => handleSelect(r)}
                      onMouseEnter={() => setSelected(i)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                        i === selected ? 'bg-[var(--primary-light)]' : ''
                      }`}
                    >
                      <span className={`flex size-8 items-center justify-center rounded-lg shrink-0 ${colorClass}`}>
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--foreground)] truncate">{r.title}</p>
                        {r.subtitle && <p className="text-xs text-[var(--gray-500)] truncate">{r.subtitle}</p>}
                      </div>
                      <span className="text-[10px] font-medium text-[var(--gray-500)] uppercase shrink-0">{r.type}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Footer hint */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-[var(--card-border)] text-[10px] text-[var(--gray-500)]">
          <span>Use <kbd className="rounded border border-[var(--card-border)] px-1 py-0.5 font-mono">↑↓</kbd> to navigate, <kbd className="rounded border border-[var(--card-border)] px-1 py-0.5 font-mono">Enter</kbd> to open</span>
          <span><kbd className="rounded border border-[var(--card-border)] px-1 py-0.5 font-mono">Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  )
}
