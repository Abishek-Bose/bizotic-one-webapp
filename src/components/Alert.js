'use client'

import { useState } from 'react'
import {
  X, Info, CheckCircle2, AlertCircle, AlertTriangle, XCircle, Bell, Moon, Sun,
} from 'lucide-react'

// Eight semantic variants matching the Bootstrap-style reference.
// Soft tints (like `alert-*` from Bootstrap 5), plus a paired outline style.
const FILLED = {
  primary:   'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950 dark:text-blue-100 dark:border-blue-900',
  secondary: 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700',
  success:   'bg-green-50 text-green-900 border-green-200 dark:bg-green-950 dark:text-green-100 dark:border-green-900',
  danger:    'bg-red-50 text-red-900 border-red-200 dark:bg-red-950 dark:text-red-100 dark:border-red-900',
  warning:   'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-900',
  info:      'bg-cyan-50 text-cyan-900 border-cyan-200 dark:bg-cyan-950 dark:text-cyan-100 dark:border-cyan-900',
  light:     'bg-white text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700',
  dark:      'bg-slate-800 text-slate-100 border-slate-900',
}

const OUTLINE = {
  primary:   'bg-white text-blue-600 border-blue-500 dark:bg-slate-950 dark:text-blue-400',
  secondary: 'bg-white text-slate-600 border-slate-400 dark:bg-slate-950 dark:text-slate-300',
  success:   'bg-white text-green-700 border-green-500 dark:bg-slate-950 dark:text-green-400',
  danger:    'bg-white text-red-600 border-red-500 dark:bg-slate-950 dark:text-red-400',
  warning:   'bg-white text-amber-700 border-amber-500 dark:bg-slate-950 dark:text-amber-400',
  info:      'bg-white text-cyan-700 border-cyan-500 dark:bg-slate-950 dark:text-cyan-400',
  light:     'bg-white text-slate-500 border-slate-300 dark:bg-slate-950',
  dark:      'bg-white text-slate-800 border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:border-slate-300',
}

const LINK_COLOR = {
  primary: 'text-blue-700 hover:underline dark:text-blue-300',
  secondary: 'text-slate-900 hover:underline dark:text-slate-100',
  success: 'text-green-800 hover:underline dark:text-green-200',
  danger: 'text-red-800 hover:underline dark:text-red-200',
  warning: 'text-amber-800 hover:underline dark:text-amber-200',
  info: 'text-cyan-800 hover:underline dark:text-cyan-200',
  light: 'text-slate-700 hover:underline dark:text-slate-200',
  dark: 'text-white hover:underline',
}

// Matches Bootstrap/Feather convention from the reference page.
const DEFAULT_ICON = {
  primary: Info,
  secondary: AlertCircle,
  success: CheckCircle2,
  danger: XCircle,
  warning: AlertTriangle,
  info: Info,
  light: Sun,
  dark: Moon,
}

export default function Alert({
  variant = 'primary',
  outlined = false,
  dismissible = false,
  icon = false,
  IconComponent,
  title,
  footer,
  children,
  className = '',
  onDismiss,
}) {
  const [open, setOpen] = useState(true)
  if (!open) return null

  const palette = outlined ? OUTLINE : FILLED
  const colorClasses = palette[variant] || palette.primary
  const Icon = IconComponent || DEFAULT_ICON[variant]

  function handleDismiss() {
    setOpen(false)
    onDismiss?.()
  }

  const hasRichContent = Boolean(title || footer)

  return (
    <div
      role="alert"
      className={`relative rounded-md border p-4 text-sm ${colorClasses} ${dismissible ? 'pr-12' : ''} ${className}`}
    >
      <div className={icon ? 'flex items-start gap-2' : ''}>
        {icon && Icon && (
          <Icon size={18} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="flex-1 min-w-0">
          {title && <h4 className="mb-1 text-base font-semibold">{title}</h4>}
          <div className={hasRichContent ? '' : ''}>{children}</div>
          {footer && (
            <>
              <hr className="my-3 border-current opacity-20" />
              <p className="mb-0 text-xs opacity-80">{footer}</p>
            </>
          )}
        </div>
      </div>
      {dismissible && (
        <button
          type="button"
          aria-label="Close"
          onClick={handleDismiss}
          className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded opacity-60 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-offset-1"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}

// Exported for consumers that want an `<a>` with the correct colour inside an alert.
export function AlertLink({ variant = 'primary', children, ...rest }) {
  return (
    <a {...rest} className={`font-semibold ${LINK_COLOR[variant] || LINK_COLOR.primary}`}>
      {children}
    </a>
  )
}
