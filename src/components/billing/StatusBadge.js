const statusConfig = {
  DRAFT: 'badge bg-[var(--background)] text-[var(--gray-500)]',
  SENT: 'badge badge-info',
  PAID: 'badge badge-success',
  PARTIALLY_PAID: 'badge badge-warning',
  OVERDUE: 'badge badge-danger',
  CANCELLED: 'badge bg-[var(--background)] text-[var(--gray-500)]',
}

export default function StatusBadge({ status }) {
  const cls = statusConfig[status] || statusConfig.DRAFT
  const label = status ? status.replace(/_/g, ' ') : 'DRAFT'

  return (
    <span className={cls}>
      {label}
    </span>
  )
}
