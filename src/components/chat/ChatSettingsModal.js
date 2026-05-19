'use client'

import { useState, useId, useEffect } from 'react'
import { X, Upload, Trash2 } from 'lucide-react'
import { useToast } from '@/components/Toast'

export default function ChatSettingsModal({ settings, onClose, onSaved }) {
  const toast = useToast()
  const [name, setName] = useState(settings?.name || 'Company Chat')

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
  const fieldId = useId()
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(settings?.logoUrl || null)
  const [removeLogo, setRemoveLogo] = useState(false)
  const [saving, setSaving] = useState(false)

  function handleFile(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      toast.error('Please choose an image file')
      return
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error('Logo must be under 5MB')
      return
    }
    setFile(f)
    setRemoveLogo(false)
    const url = URL.createObjectURL(f)
    setPreview(url)
  }

  function handleRemove() {
    setFile(null)
    setPreview(null)
    setRemoveLogo(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('name', name.trim())
      if (file) fd.append('logo', file)
      if (removeLogo) fd.append('removeLogo', '1')

      const res = await fetch('/api/chat/settings', { method: 'PUT', body: fd })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to save')
        return
      }
      toast.success('Chat settings updated')
      onSaved?.(data.settings)
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  const inputClass = 'w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)]'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-md rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Edit Company Chat</h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Logo */}
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-2">Logo</label>
            <div className="flex items-center gap-4">
              <div
                className="flex items-center justify-center rounded-full overflow-hidden shrink-0"
                style={{ width: 64, height: 64, background: 'var(--background)', border: '1px solid var(--card-border)' }}
              >
                {preview ? (
                  <img src={preview} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-lg font-bold text-[var(--gray-500)]">
                    {name.charAt(0)?.toUpperCase() || '?'}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 cursor-pointer rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] hover:border-[var(--primary)]">
                  <Upload size={14} />
                  Upload image
                  <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
                </label>
                {preview && (
                  <button
                    type="button"
                    onClick={handleRemove}
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <Trash2 size={15} /> Remove logo
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-[var(--gray-500)] mt-2">PNG or JPG, up to 5MB.</p>
          </div>

          {/* Name */}
          <div>
            <label htmlFor={`${fieldId}-name`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Group name <span className="text-red-500">*</span>
            </label>
            <input id={`${fieldId}-name`}
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Company Chat"
              maxLength={80}
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--card-border)]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
