import { ArrowUp, ArrowDown } from 'lucide-react'
import Avatar from '@/components/Avatar'

// Dashboard-variant KPI tile — identical typography/padding/icon-container
// to <StatsCard /> so a page that mixes the two reads as one design system.
// KpiStatCard adds delta % indicator + avatar stack on top of the same shell.
export default function KpiStatCard({
  label,
  value,
  delta,
  deltaSuffix = 'vs Last Period',
  icon: Icon,
  iconBg = 'var(--primary-light)',
  iconColor = 'var(--primary)',
  avatarStack,
  isEstimate = false,
}) {
  const hasDelta = delta !== undefined && delta !== null
  const isPositive = hasDelta && delta >= 0
  const deltaColor = isPositive
    ? 'text-green-600 bg-green-50 dark:bg-green-950 dark:text-green-400'
    : 'text-red-600 bg-red-50 dark:bg-red-950 dark:text-red-400'

  return (
    <div className="card card-body">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-[var(--gray-500)]">{label}</p>
          <p className="mt-2 text-xl lg:text-2xl font-bold text-[var(--foreground)]">
            {value}
            {isEstimate && <span className="ml-1 text-xs font-normal text-[var(--gray-500)]">(est.)</span>}
          </p>
          {hasDelta && (
            <div className="mt-2 flex items-center gap-1.5">
              <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium ${deltaColor}`}>
                {isPositive ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
                {Math.abs(delta).toFixed(1)}%
              </span>
              <span className="text-xs text-[var(--gray-500)]">{deltaSuffix}</span>
            </div>
          )}
          {avatarStack && avatarStack.length > 0 && (
            <div className="mt-2 flex -space-x-2">
              {avatarStack.slice(0, 5).map((a, i) => (
                <Avatar
                  key={i}
                  name={a.name}
                  src={a.profilePicture}
                  size={28}
                  className="border-2 border-[var(--card-bg)]"
                />
              ))}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className="flex h-10 w-10 items-center justify-center rounded-md"
            style={{ background: iconBg }}
          >
            <Icon size={20} style={{ color: iconColor }} />
          </div>
        )}
      </div>
    </div>
  )
}
