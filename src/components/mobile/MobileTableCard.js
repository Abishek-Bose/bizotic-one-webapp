'use client'

// One row of a list rendered as a stacked card — meant for use below the
// `md` breakpoint where a real <table> requires horizontal scrolling.
//
// Layout:
//   Title (primary, bold)
//   Subtitle (gray)
//   ─────────────────
//   Label: Value
//   Label: Value
//   ─────────────────
//   [actions...]      ← full-width footer
//
// Title / subtitle stick to the top so the most-important field is always
// visible at a glance. `fields` is the long list. `actions` lives at the
// bottom as a full-width footer so multi-button rows (status transitions,
// edit, upload) don't cramp into a top-right corner.
//
// Tap-to-open: pass `onClick` to make the whole card tappable; actions
// inside the slot stop propagation so they don't fire onClick by mistake.

export default function MobileTableCard({
  title,
  subtitle,
  fields = [],
  actions,
  onClick,
}) {
  const clickable = typeof onClick === 'function'
  return (
    <div
      onClick={clickable ? onClick : undefined}
      className="card p-3"
      style={{
        cursor: clickable ? 'pointer' : 'default',
        transition: 'background 0.15s',
      }}
      onMouseEnter={clickable ? e => (e.currentTarget.style.background = 'var(--background)') : undefined}
      onMouseLeave={clickable ? e => (e.currentTarget.style.background = '') : undefined}
    >
      {(title || subtitle) && (
        <div className="min-w-0">
          {title && (
            <div className="text-sm font-semibold truncate" style={{ color: 'var(--foreground)' }}>
              {title}
            </div>
          )}
          {subtitle && (
            <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--gray-500)' }}>
              {subtitle}
            </div>
          )}
        </div>
      )}

      {fields.length > 0 && (
        <dl
          className="mt-3 pt-3 space-y-1.5"
          style={{ borderTop: (title || subtitle) ? '1px solid var(--card-border)' : 'none' }}
        >
          {fields.map((f, i) => (
            <div key={i} className="flex items-baseline justify-between gap-3 text-xs">
              <dt className="flex-shrink-0" style={{ color: 'var(--gray-500)' }}>{f.label}</dt>
              <dd className="text-right min-w-0 truncate" style={{ color: 'var(--foreground)' }}>
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {actions && (
        <div
          onClick={e => e.stopPropagation()}
          className="mt-3 pt-3 flex flex-wrap items-center gap-2 justify-end"
          style={{ borderTop: '1px solid var(--card-border)' }}
        >
          {actions}
        </div>
      )}
    </div>
  )
}
