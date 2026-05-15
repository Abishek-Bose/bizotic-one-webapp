'use client'

import TaskCategoryDeadlinesPage from '@/components/overview/TaskCategoryDeadlinesPage'

const CATEGORIES = [
  { key: 'NetWorth', label: 'NetWorth' },
  { key: 'UDIN', label: 'UDIN' },
  { key: 'Liquidity Certificate', label: 'Liquidity Certificate' },
  { key: 'Valuation Certificate', label: 'Valuation Certificate' },
  { key: 'CA Other', label: 'Other' },
]

export default function CaCertificateDeadlinesPage() {
  return (
    <TaskCategoryDeadlinesPage
      title="CA Certificate Form Deadlines"
      breadcrumb={['Home', 'CA Certificate', 'Form Deadlines']}
      categories={CATEGORIES}
    />
  )
}
