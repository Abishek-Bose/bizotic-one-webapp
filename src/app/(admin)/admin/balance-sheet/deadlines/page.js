'use client'

import TaskCategoryDeadlinesPage from '@/components/overview/TaskCategoryDeadlinesPage'

const CATEGORIES = [
  { key: '1 Year Balance', label: 'Balance Sheet' },
  { key: '2 Year Balance', label: 'Balance Sheet Estimated & Projected' },
  { key: '3 Year Balance', label: 'CMA Report' },
  { key: '4 Year Balance', label: 'Project Report' },
  { key: 'BS Other', label: 'Other' },
]

export default function BalanceSheetDeadlinesPage() {
  return (
    <TaskCategoryDeadlinesPage
      title="Balance Sheet Form Deadlines"
      breadcrumb={['Home', 'Balance Sheet', 'Form Deadlines']}
      categories={CATEGORIES}
    />
  )
}
