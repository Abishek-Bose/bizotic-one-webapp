'use client'

import { useCallback, useRef, useState } from 'react'
import { Upload, FileText, X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'

// Drag-and-drop multi-file uploader. UI-only — the caller controls how each
// file is uploaded by passing an async `uploadFile(file)` that resolves on
// success and rejects on failure. We track per-file progress: queued →
// uploading → done | error.
//
// Used by the portal Documents and Requests pages, and intentionally
// portal-agnostic so other surfaces (staff document panels, future
// attachment flows) can reuse it.
export default function DropZone({
  uploadFile,
  accept,
  maxSizeBytes = 50 * 1024 * 1024, // 50 MB cap
  hint = 'Drop files here, or click to browse',
  onComplete,
  disabled = false,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  // queue: [{ id, file, status, error? }] where status = queued|uploading|done|error
  const [queue, setQueue] = useState([])

  const handleFiles = useCallback(
    async (files) => {
      if (disabled) return
      const toAdd = Array.from(files).map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        status: 'queued',
      }))
      // Reject anything over the size cap up front so the user gets feedback
      // before we start a slow upload that will fail anyway.
      const accepted = toAdd.filter((q) => {
        if (q.file.size > maxSizeBytes) {
          q.status = 'error'
          q.error = `Too large (max ${Math.round(maxSizeBytes / 1024 / 1024)} MB)`
        }
        return true
      })
      setQueue((prev) => [...prev, ...accepted])

      let successes = 0
      for (const q of accepted) {
        if (q.status === 'error') continue
        setQueue((prev) => prev.map((item) => (item.id === q.id ? { ...item, status: 'uploading' } : item)))
        try {
          await uploadFile(q.file)
          successes++
          setQueue((prev) => prev.map((item) => (item.id === q.id ? { ...item, status: 'done' } : item)))
        } catch (err) {
          setQueue((prev) =>
            prev.map((item) => (item.id === q.id ? { ...item, status: 'error', error: err?.message || 'Upload failed' } : item))
          )
        }
      }

      if (successes > 0) onComplete?.(successes)
    },
    [uploadFile, maxSizeBytes, onComplete, disabled],
  )

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    if (e.dataTransfer?.files?.length) handleFiles(e.dataTransfer.files)
  }

  function onPick(e) {
    if (e.target.files?.length) handleFiles(e.target.files)
    e.target.value = '' // allow re-picking the same file
  }

  function removeFromQueue(id) {
    setQueue((prev) => prev.filter((item) => item.id !== id))
  }

  function clearDone() {
    setQueue((prev) => prev.filter((item) => item.status !== 'done'))
  }

  const anyDone = queue.some((q) => q.status === 'done')
  const anyActive = queue.some((q) => q.status === 'uploading' || q.status === 'queued')

  return (
    <div className="space-y-3">
      {/* Drop target */}
      <label
        htmlFor={undefined}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          disabled
            ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
            : dragging
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/40'
        }`}
      >
        <Upload size={22} className={dragging ? 'text-indigo-600' : 'text-slate-500'} />
        <p className="text-sm font-medium text-slate-700">{hint}</p>
        <p className="text-xs text-slate-500">
          Multiple files OK · up to {Math.round(maxSizeBytes / 1024 / 1024)} MB each
        </p>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept={accept}
          multiple
          onChange={onPick}
          disabled={disabled}
        />
      </label>

      {/* Queue list */}
      {queue.length > 0 && (
        <div className="space-y-1.5">
          {queue.map((q) => (
            <div
              key={q.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <FileText size={14} className="flex-none text-slate-400" />
                <span className="truncate text-slate-800">{q.file.name}</span>
                <span className="flex-none text-xs text-slate-400">
                  {(q.file.size / 1024).toFixed(0)} KB
                </span>
              </div>
              <div className="flex flex-none items-center gap-2">
                {q.status === 'queued' && <span className="text-xs text-slate-400">Queued</span>}
                {q.status === 'uploading' && (
                  <span className="flex items-center gap-1 text-xs text-indigo-600">
                    <Loader2 size={12} className="animate-spin" /> Uploading
                  </span>
                )}
                {q.status === 'done' && (
                  <span className="flex items-center gap-1 text-xs text-emerald-600">
                    <CheckCircle2 size={12} /> Done
                  </span>
                )}
                {q.status === 'error' && (
                  <span className="flex items-center gap-1 text-xs text-red-600" title={q.error}>
                    <AlertCircle size={12} /> {q.error || 'Failed'}
                  </span>
                )}
                {(q.status === 'done' || q.status === 'error') && (
                  <button
                    type="button"
                    onClick={() => removeFromQueue(q.id)}
                    aria-label="Remove from list"
                    className="text-slate-300 hover:text-slate-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}

          {anyDone && !anyActive && (
            <button
              type="button"
              onClick={clearDone}
              className="text-xs text-slate-500 hover:text-slate-700 hover:underline"
            >
              Clear completed
            </button>
          )}
        </div>
      )}
    </div>
  )
}
