'use client'

// One row of a list rendered as a stacked card — meant for use below the
// `md` breakpoint where a real <table> requires horizontal scrolling.
//
// Layout:
//   Title (primary, bold)         [actions]
//   Subtitle (gray)
//   ─────────────────
//   Label: Value
//   Label: Value
//
// Title / subtitle are sticky to the top so the most-important field is
// always visible at a glance. `fields` is the long list under the rule.
// `actions` is a slot — typically an OverflowMenu — pinned top-right.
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
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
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
        {actions && (
          <div onClick={e => e.stopPropagation()} className="flex-shrink-0">
            {actions}
          </div>
        )}
      </div>

      {fields.length > 0 && (
        <dl className="mt-3 pt-3 space-y-1.5" style={{ borderTop: '1px solid var(--card-border)' }}>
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
    </div>
  )
}
