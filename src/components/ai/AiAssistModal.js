'use client'

import { useState, useEffect, useCallback } from 'react'
import { X, Sparkles, AlertTriangle, Copy, Check, Save } from 'lucide-react'
import { useToast } from '@/components/Toast'

// Reusable advisory-AI modal. Calls `endpoint` with `payload`, shows the draft
// as editable text with a persistent "AI-generated, verify" banner, and (when
// `saveEntity` is given) lets the user explicitly accept/save the draft.
//
// Handles graceful states: 402 → upgrade prompt, 503 → not-configured.
export default function AiAssistModal({ open, onClose, title, endpoint, payload, feature, saveEntity }) {
  const [loading, setLoading] = useState(false)
  const [text, setText] = useState('')
  const [state, setState] = useState('idle') // idle | ok | upgrade | unconfigured | error
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const run = useCallback(async () => {
    setLoading(true)
    setState('idle')
    setText('')
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {}),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 402) {
        setState('upgrade')
        setMessage(data.error || 'This feature requires a higher plan.')
      } else if (res.status === 503) {
        setState('unconfigured')
        setMessage(data.error || 'AI is not configured.')
      } else if (!res.ok) {
        setState('error')
        setMessage(data.error || 'Something went wrong.')
      } else {
        setState('ok')
        setText(data.text || '')
        if (Array.isArray(data.anomalies) && data.anomalies.length === 0 && !data.text) {
          setMessage('No anomalies detected.')
        }
      }
    } catch {
      setState('error')
      setMessage('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [endpoint, payload])

  useEffect(() => {
    if (open) run()
  }, [open, run])

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* clipboard unavailable */ }
  }

  async function handleSave() {
    if (!saveEntity) return
    setSaving(true)
    try {
      const res = await fetch('/api/ai/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feature, content: text, ...saveEntity }),
      })
      if (res.ok) toast.success('Draft saved')
      else toast.error('Failed to save draft')
    } catch {
      toast.error('Failed to save draft')
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between border-b border-[var(--card-border)] bg-[var(--card-bg)] px-5 py-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--foreground)]">
            <Sparkles size={16} className="text-[var(--primary)]" /> {title}
          </h2>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {loading && (
            <div className="flex items-center gap-3 py-8 text-sm text-[var(--gray-500)]">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
              Generating draft…
            </div>
          )}

          {!loading && state === 'upgrade' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {message} <a href="/billing" className="font-semibold underline">Upgrade your plan →</a>
            </div>
          )}

          {!loading && state === 'unconfigured' && (
            <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-4 text-sm text-[var(--gray-500)]">
              AI assist isn’t set up for this workspace yet. An administrator needs to add an AI API key. The rest of the app is unaffected.
            </div>
          )}

          {!loading && state === 'error' && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
              {message} <button onClick={run} className="font-semibold underline">Retry</button>
            </div>
          )}

          {!loading && state === 'ok' && (
            <>
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
                <AlertTriangle size={14} className="mt-0.5 flex-none" />
                <span>AI-generated draft — verify all facts, dates, and figures before use. Nothing is filed or sent automatically.</span>
              </div>
              {message && <p className="text-sm text-[var(--gray-500)]">{message}</p>}
              {text && (
                <>
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={16}
                    className="form-input w-full font-mono text-xs leading-relaxed"
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <button onClick={handleCopy} className="btn btn-secondary flex items-center gap-1.5">
                      {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
                    </button>
                    {saveEntity && (
                      <button onClick={handleSave} disabled={saving} className="btn btn-primary flex items-center gap-1.5">
                        <Save size={14} /> {saving ? 'Saving…' : 'Accept & save'}
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
