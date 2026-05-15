'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

// Modal that becomes a slide-up bottom sheet on mobile (full viewport,
// scrollable body) and a centered modal on `md+`. Same API as the
// existing in-place modals — drop-in replacement for the long-form
// modals (Grant WFH, Add Client, etc.) where mobile users currently
// fight with cramped centered dialogs.
//
// API:
//   open       boolean — render on/off
//   onClose    () => void — backdrop click, X click, Escape key
//   title      ReactNode — sticky header
//   children   ReactNode — scrollable body
//   footer     ReactNode — sticky footer (e.g. Cancel + Submit buttons)
//   size       'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' —
//              desktop max-width (default 'md'). Larger sizes are useful
//              for multi-column forms (e.g. Net Price Quote builder).
//
// Touch behavior: backdrop is fixed full-screen; content slides from
// bottom with a transform so iOS Safari doesn't shift the layout.
// Body scroll on the page is locked while the sheet is open.

const SIZE_MAX_WIDTH = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
}

export default function BottomSheet({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  const maxW = SIZE_MAX_WIDTH[size] || SIZE_MAX_WIDTH.md

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className={`card w-full ${maxW} flex flex-col max-h-[92vh] md:max-h-[85vh] md:rounded-xl rounded-t-2xl md:rounded-b-xl`}
        style={{
          // Slide-up enter on mobile via transform (iOS-safe).
          animation: 'bs-slide-up 200ms ease',
        }}
      >
        {title && (
          <div
            className="flex items-center justify-between gap-3 px-5 py-3 flex-shrink-0"
            style={{ borderBottom: '1px solid var(--card-border)' }}
          >
            <div className="text-base font-bold min-w-0 truncate" style={{ color: 'var(--foreground)' }}>
              {title}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 flex-shrink-0"
              style={{ color: 'var(--gray-500)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--background)')}
              onMouseLeave={e => (e.currentTarget.style.background = '')}
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div
            className="flex flex-wrap items-center justify-end gap-2 px-5 py-3 flex-shrink-0"
            style={{ borderTop: '1px solid var(--card-border)' }}
          >
            {footer}
          </div>
        )}
      </div>
      <style>{`
        @keyframes bs-slide-up {
          from { transform: translateY(20px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </div>
  )
}
