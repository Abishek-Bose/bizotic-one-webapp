import Link from 'next/link'

export default function StatsCard({ label, value, subtitle, icon: Icon, iconBg, change, changeDirection, href }) {
  const cardClass = `card card-body transition-shadow hover:shadow-md ${href ? 'cursor-pointer hover:-translate-y-0.5 transition-transform' : ''}`

  const content = (
    <>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[13px] font-medium" style={{ color: 'var(--gray-500)' }}>{label}</p>
          <p className="mt-2 text-xl lg:text-2xl font-bold" style={{ color: 'var(--foreground)' }}>{value}</p>
        </div>
        {Icon && (
          <div
            className="flex h-10 w-10 items-center justify-center rounded-md"
            style={{ background: iconBg ? `${iconBg}18` : 'var(--primary-light)' }}
          >
            <Icon size={20} style={{ color: iconBg || 'var(--primary)' }} />
          </div>
        )}
      </div>
      {(change !== undefined || subtitle) && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          {change !== undefined && (
            <span
              className="flex items-center gap-0.5 font-medium"
              style={{ color: changeDirection === 'down' ? 'var(--danger)' : 'var(--success)' }}
            >
              {changeDirection === 'down' ? '↓' : '↑'} {Math.abs(change)}%
            </span>
          )}
          {subtitle && (
            <span style={{ color: 'var(--gray-500)' }}>{subtitle}</span>
          )}
        </div>
      )}
    </>
  )

  if (href) {
    return (
      <Link href={href} className={cardClass} style={{ display: 'block' }}>
        {content}
      </Link>
    )
  }

  return <div className={cardClass}>{content}</div>
}
