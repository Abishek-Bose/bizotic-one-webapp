'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

// Shared list-page data hook. Owns page / pageSize / loading / total and resets
// to page 1 when filters change — done DURING RENDER (React's recommended
// "adjust state when a prop changes" pattern), NOT in an effect, so it doesn't
// trip the repo's react-hooks/set-state-in-effect rule.
//
// Usage:
//   const { rows, total, totalPages, page, setPage, pageSize, setPageSize,
//           loading, error, refetch } = useListQuery({
//     url: '/api/tasks', filters: { status, search }, rowsKey: 'tasks',
//   })
//
// The API is expected to return { [rowsKey]: [], total, totalPages } and to
// accept `page` and `limit` query params plus whatever keys are in `filters`.
export default function useListQuery({ url, filters = {}, rowsKey = 'rows', pageSize: initialPageSize = 25, debounceMs = 250 } = {}) {
  const filterKey = JSON.stringify(filters)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  // Reset to page 1 when filters change — synchronous state adjustment during
  // render (no effect). React re-renders immediately with page = 1.
  const [lastFilterKey, setLastFilterKey] = useState(filterKey)
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey)
    setPage(1)
  }

  const refetch = useCallback(() => setReloadToken((t) => t + 1), [])

  const buildUrl = useCallback(() => {
    const params = new URLSearchParams()
    params.set('page', String(page))
    params.set('limit', String(pageSize))
    for (const [k, v] of Object.entries(filters)) {
      if (v !== '' && v != null) params.set(k, String(v))
    }
    return `${url}?${params.toString()}`
    // filterKey stands in for `filters` so the dependency stays stable-by-value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, page, pageSize, filterKey])

  useEffect(() => {
    let cancelled = false
    const ctrl = new AbortController()
    const run = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(buildUrl(), { signal: ctrl.signal })
        const data = await res.json().catch(() => ({}))
        if (cancelled) return
        if (!res.ok) { setError(data.error || 'Failed to load'); setRows([]); return }
        setRows(data[rowsKey] || [])
        setTotal(data.total ?? (data[rowsKey]?.length || 0))
        setTotalPages(data.totalPages ?? 1)
      } catch (e) {
        if (!cancelled && e.name !== 'AbortError') { setError('Network error'); setRows([]) }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    const t = setTimeout(run, debounceMs)
    return () => { cancelled = true; ctrl.abort(); clearTimeout(t) }
  }, [buildUrl, rowsKey, debounceMs, reloadToken])

  return { rows, setRows, total, totalPages, page, setPage, pageSize, setPageSize, loading, error, refetch }
}
