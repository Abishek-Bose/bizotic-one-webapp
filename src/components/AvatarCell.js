// Reusable table cell: circular avatar + name + optional subtext.
// Matches the reference CRM's name-column pattern (32px circle left of name).
// The avatar visual is delegated to <Avatar /> so a person's HSL colour is
// consistent everywhere they appear.
//
// Usage:
//   <AvatarCell name="John Doe" subtext="john@email.com" src={profilePic} />

import Avatar from './Avatar'

export default function AvatarCell({ name, subtext, src, size = 32 }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={name} src={src} size={size} />
      <div className="min-w-0">
        <p className="text-sm font-medium text-[var(--foreground)] truncate">{name || '—'}</p>
        {subtext && (
          <p className="text-xs text-[var(--gray-500)] truncate">{subtext}</p>
        )}
      </div>
    </div>
  )
}
