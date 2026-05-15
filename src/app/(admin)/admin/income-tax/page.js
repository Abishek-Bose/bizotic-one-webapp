'use client'

import {
  FileText, Receipt, Bell, MoreHorizontal,
} from 'lucide-react'
import TaskSectionOverview from '@/components/overview/TaskSectionOverview'

// Sub-categories must match the strings used in /admin/tasks?category=...
// (and the Task.category column in the DB).
const CARDS = [
  { key: 'ITR1', label: 'ITR1', href: '/admin/tasks?category=ITR1', icon: FileText, accent: 'text-blue-600' },
  { key: 'ITR2', label: 'ITR2', href: '/admin/tasks?category=ITR2', icon: FileText, accent: 'text-blue-600' },
  { key: 'ITR3', label: 'ITR3', href: '/admin/tasks?category=ITR3', icon: FileText, accent: 'text-blue-600' },
  { key: 'ITR4', label: 'ITR4', href: '/admin/tasks?category=ITR4', icon: FileText, accent: 'text-blue-600' },
  { key: 'ITR5', label: 'ITR5', href: '/admin/tasks?category=ITR5', icon: FileText, accent: 'text-blue-600' },
  { key: 'ITR6', label: 'ITR6', href: '/admin/tasks?category=ITR6', icon: FileText, accent: 'text-blue-600' },
  { key: 'ITR7', label: 'ITR7', href: '/admin/tasks?category=ITR7', icon: FileText, accent: 'text-blue-600' },
  { key: 'TDS Filling', label: 'TDS Filling', href: '/admin/tasks?category=TDS+Filling', icon: Receipt, accent: 'text-emerald-600' },
  { key: 'IT Notice', label: 'Notice', href: '/admin/tasks?category=IT+Notice', icon: Bell, accent: 'text-orange-600' },
  { key: 'IT Other', label: 'Other', href: '/admin/tasks?category=IT+Other', icon: MoreHorizontal, accent: 'text-[var(--gray-500)]' },
]

export default function IncomeTaxOverviewPage() {
  return (
    <TaskSectionOverview
      title="Income Tax Overview"
      breadcrumb={['Home', 'Income Tax', 'Overview']}
      summaryLabel="Income Tax"
      cards={CARDS}
    />
  )
}
