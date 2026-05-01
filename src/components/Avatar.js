// Reusable avatar circle. Renders a profile image when src is provided,
// otherwise the user's initials on an HSL pastel derived from their name
// (so the same person renders the same colour everywhere).
//
// Sizes match the existing usage spread:
//   xs = 24, sm = 28, md = 32, lg = 40, xl = 48
// Pass size as a preset key OR as a number for one-off cases.
//
// Usage:
//   <Avatar name="John Doe" src={profilePic} size="md" />
//   <Avatar name="John Doe" size={36} />

const SIZE_MAP = {
  xs: 24,
  sm: 28,
  md: 32,
  lg: 40,
  xl: 48,
}

function initialsOf(name) {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join('') || '?'
}

function hueOf(name) {
  return Array.from(name || '?').reduce((a, c) => (a + c.charCodeAt(0)) % 360, 0)
}

export default function Avatar({ name, src, size = 'md', className = '', alt }) {
  const px = typeof size === 'number' ? size : (SIZE_MAP[size] ?? SIZE_MAP.md)
  const fontSize = Math.max(10, Math.round(px * 0.4))

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt ?? name ?? ''}
        width={px}
        height={px}
        className={`rounded-full border border-[var(--card-border)] object-cover shrink-0 ${className}`}
        style={{ width: px, height: px }}
      />
    )
  }

  const hue = hueOf(name)
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border border-[var(--card-border)] font-semibold shrink-0 ${className}`}
      style={{
        width: px,
        height: px,
        fontSize,
        background: `hsl(${hue}, 70%, 90%)`,
        color: `hsl(${hue}, 55%, 30%)`,
      }}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  )
}
