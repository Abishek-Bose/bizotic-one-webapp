// Standard empty-state. Use everywhere a list/table has no data.
//
// Usage:
//   <EmptyState
//     icon={Users}
//     title="No clients yet"
//     description="Add your first client to start tracking deals."
//     action={<button className="btn btn-primary">+ Add Client</button>}
//   />
//
// Or for table cells (inside a tr/td), pass `inline` so it renders without
// the outer card wrapper.

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  inline = false,
  className = '',
}) {
  const inner = (
    <>
      {Icon && (
        <div
          className="flex items-center justify-center rounded-full mb-4"
          style={{
            width: 56,
            height: 56,
            background: 'var(--background)',
            color: 'var(--gray-500)',
          }}
        >
          <Icon size={28} />
        </div>
      )}
      {title && (
        <p className="text-sm font-semibold text-[var(--foreground)] mb-1">{title}</p>
      )}
      {description && (
        <p className="text-xs text-[var(--gray-500)] mb-4 max-w-sm">{description}</p>
      )}
      {action && <div className="flex items-center gap-2">{action}</div>}
    </>
  )

  if (inline) {
    return (
      <div className={`flex flex-col items-center justify-center py-10 text-center ${className}`}>
        {inner}
      </div>
    )
  }

  return (
    <div className={`card flex flex-col items-center justify-center px-5 py-12 text-center ${className}`}>
      {inner}
    </div>
  )
}
