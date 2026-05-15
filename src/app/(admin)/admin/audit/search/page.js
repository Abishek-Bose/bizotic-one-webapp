'use client'

import TaskSectionSearch from '@/components/search/TaskSectionSearch'

// `key` MUST match the Task.category string used in the DB.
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

export default function AuditSearchPage() {
  return (
    <TaskSectionSearch
      title="Search Audit"
      breadcrumb={['Home', 'Audit', 'Search']}
      categories={CATEGORIES}
    />
  )
}
