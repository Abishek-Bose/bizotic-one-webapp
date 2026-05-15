'use client'

import TaskCategoryDeadlinesPage from '@/components/overview/TaskCategoryDeadlinesPage'

const CATEGORIES = [
  { key: 'Statutory Audit', label: 'Statutory Audit' },
  { key: 'Tax Audit', label: 'Tax Audit' },
  { key: 'Internal Audit', label: 'Internal Audit' },
  { key: 'Stock Audit', label: 'Stock Audit' },
  { key: 'GST Audit', label: 'GST Audit' },
  { key: 'Concurrent Audit', label: 'Concurrent Audit' },
  { key: 'Bank Audit', label: 'Bank Audit' },
  { key: 'Audit Other', label: 'Other' },
]

export default function AuditDeadlinesPage() {
  return (
    <TaskCategoryDeadlinesPage
      title="Audit Form Deadlines"
      breadcrumb={['Home', 'Audit', 'Form Deadlines']}
      categories={CATEGORIES}
    />
  )
}
