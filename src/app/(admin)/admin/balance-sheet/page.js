'use client'

import { BarChart3, MoreHorizontal } from 'lucide-react'
import TaskSectionOverview from '@/components/overview/TaskSectionOverview'

// Labels match the sidebar — the underlying Task.category strings (the
// `key` field) are the historical "N Year Balance" codes the DB uses.
const CARDS = [
  { key: '1 Year Balance', label: 'Balance Sheet', href: '/admin/tasks?category=1+Year+Balance', icon: BarChart3, accent: 'text-indigo-600' },
  { key: '2 Year Balance', label: 'Balance Sheet Estimated & Projected', href: '/admin/tasks?category=2+Year+Balance', icon: BarChart3, accent: 'text-indigo-600' },
  { key: '3 Year Balance', label: 'CMA Report', href: '/admin/tasks?category=3+Year+Balance', icon: BarChart3, accent: 'text-indigo-600' },
  { key: '4 Year Balance', label: 'Project Report', href: '/admin/tasks?category=4+Year+Balance', icon: BarChart3, accent: 'text-indigo-600' },
  { key: 'BS Other', label: 'Other', href: '/admin/tasks?category=BS+Other', icon: MoreHorizontal, accent: 'text-[var(--gray-500)]' },
]

export default function BalanceSheetOverviewPage() {
  return (
    <TaskSectionOverview
      title="Balance Sheet Overview"
      breadcrumb={['Home', 'Balance Sheet', 'Overview']}
      summaryLabel="Balance Sheet"
      cards={CARDS}
    />
  )
}
