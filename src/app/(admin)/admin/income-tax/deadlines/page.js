'use client'

import TaskCategoryDeadlinesPage from '@/components/overview/TaskCategoryDeadlinesPage'

const CATEGORIES = [
  { key: 'ITR1', label: 'ITR1' },
  { key: 'ITR2', label: 'ITR2' },
  { key: 'ITR3', label: 'ITR3' },
  { key: 'ITR4', label: 'ITR4' },
  { key: 'ITR5', label: 'ITR5' },
  { key: 'ITR6', label: 'ITR6' },
  { key: 'ITR7', label: 'ITR7' },
  { key: 'TDS Filling', label: 'TDS Filling' },
  { key: 'IT Notice', label: 'Notice' },
  { key: 'IT Other', label: 'Other' },
]

export default function IncomeTaxDeadlinesPage() {
  return (
    <TaskCategoryDeadlinesPage
      title="Income Tax Form Deadlines"
      breadcrumb={['Home', 'Income Tax', 'Form Deadlines']}
      categories={CATEGORIES}
    />
  )
}
