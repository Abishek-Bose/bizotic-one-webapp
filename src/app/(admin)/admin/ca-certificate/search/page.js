'use client'

import TaskSectionSearch from '@/components/search/TaskSectionSearch'

const CATEGORIES = [
  { key: 'NetWorth', label: 'NetWorth' },
  { key: 'UDIN', label: 'UDIN' },
  { key: 'Liquidity Certificate', label: 'Liquidity Certificate' },
  { key: 'Valuation Certificate', label: 'Valuation Certificate' },
  { key: 'CA Other', label: 'Other' },
]

export default function CaCertificateSearchPage() {
  return (
    <TaskSectionSearch
      title="Search CA Certificate"
      breadcrumb={['Home', 'CA Certificate', 'Search']}
      categories={CATEGORIES}
    />
  )
}
