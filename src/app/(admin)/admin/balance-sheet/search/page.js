'use client'

import TaskSectionSearch from '@/components/search/TaskSectionSearch'

const CATEGORIES = [
  { key: '1 Year Balance', label: 'Balance Sheet' },
  { key: '2 Year Balance', label: 'Balance Sheet Estimated & Projected' },
  { key: '3 Year Balance', label: 'CMA Report' },
  { key: '4 Year Balance', label: 'Project Report' },
  { key: 'BS Other', label: 'Other' },
]

export default function BalanceSheetSearchPage() {
  return (
    <TaskSectionSearch
      title="Search Balance Sheet"
      breadcrumb={['Home', 'Balance Sheet', 'Search']}
      categories={CATEGORIES}
    />
  )
}
