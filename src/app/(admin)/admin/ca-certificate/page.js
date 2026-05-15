'use client'

import { Award, MoreHorizontal } from 'lucide-react'
import TaskSectionOverview from '@/components/overview/TaskSectionOverview'

const CARDS = [
  { key: 'NetWorth', label: 'NetWorth', href: '/admin/tasks?category=NetWorth', icon: Award, accent: 'text-amber-600' },
  { key: 'UDIN', label: 'UDIN', href: '/admin/tasks?category=UDIN', icon: Award, accent: 'text-amber-600' },
  { key: 'Liquidity Certificate', label: 'Liquidity Certificate', href: '/admin/tasks?category=Liquidity+Certificate', icon: Award, accent: 'text-amber-600' },
  { key: 'Valuation Certificate', label: 'Valuation Certificate', href: '/admin/tasks?category=Valuation+Certificate', icon: Award, accent: 'text-amber-600' },
  { key: 'CA Other', label: 'Other', href: '/admin/tasks?category=CA+Other', icon: MoreHorizontal, accent: 'text-[var(--gray-500)]' },
]

export default function CaCertificateOverviewPage() {
  return (
    <TaskSectionOverview
      title="CA Certificate Overview"
      breadcrumb={['Home', 'CA Certificate', 'Overview']}
      summaryLabel="CA Certificate"
      cards={CARDS}
    />
  )
}
