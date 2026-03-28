const statusConfig = {
  DRAFT: { bg: 'bg-zinc-100 dark:bg-zinc-800', text: 'text-zinc-600 dark:text-zinc-400' },
  SENT: { bg: 'bg-blue-50 dark:bg-blue-950', text: 'text-blue-600 dark:text-blue-400' },
  PAID: { bg: 'bg-green-50 dark:bg-green-950', text: 'text-green-600 dark:text-green-400' },
  PARTIALLY_PAID: { bg: 'bg-amber-50 dark:bg-amber-950', text: 'text-amber-600 dark:text-amber-400' },
  OVERDUE: { bg: 'bg-red-50 dark:bg-red-950', text: 'text-red-600 dark:text-red-400' },
  CANCELLED: { bg: 'bg-zinc-100 dark:bg-zinc-800', text: 'text-zinc-400 dark:text-zinc-500' },
}

export default function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.DRAFT
  const label = status ? status.replace(/_/g, ' ') : 'DRAFT'

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.bg} ${config.text}`}>
      {label}
    </span>
  )
}
