// Reusable table cell: circular avatar + name + optional subtext.
// Matches the reference CRM's name-column pattern (32px circle left of name).
//
// Usage:
//   <AvatarCell name="John Doe" subtext="john@email.com" src={profilePic} />

export default function AvatarCell({ name, subtext, src, size = 32 }) {
  const initials = (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join('') || '?'
  const hue = Array.from(name || '?').reduce((a, c) => (a + c.charCodeAt(0)) % 360, 0)

  return (
    <div className="flex items-center gap-2.5">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name || ''}
          width={size}
          height={size}
          className="rounded-full border border-[var(--card-border)] object-cover shrink-0"
          style={{ width: size, height: size }}
        />
      ) : (
        <span
          className="inline-flex items-center justify-center rounded-full border border-[var(--card-border)] text-xs font-semibold shrink-0"
          style={{
            width: size,
            height: size,
            background: `hsl(${hue}, 70%, 90%)`,
            color: `hsl(${hue}, 55%, 30%)`,
          }}
          aria-hidden="true"
        >
          {initials}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-[var(--foreground)] truncate">{name || '—'}</p>
        {subtext && (
          <p className="text-xs text-[var(--gray-500)] truncate">{subtext}</p>
        )}
      </div>
    </div>
  )
}
