'use client'

import {
  FileCheck, Landmark, ClipboardList, Boxes, Receipt, RefreshCw, Banknote, MoreHorizontal,
} from 'lucide-react'
import TaskSectionOverview from '@/components/overview/TaskSectionOverview'

// `key` MUST match the Task.category string used in the DB.
const CARDS = [
  { key: 'Statutory Audit', label: 'Statutory Audit', href: '/admin/tasks?category=Statutory+Audit', icon: FileCheck, accent: 'text-indigo-600' },
  { key: 'Tax Audit', label: 'Tax Audit', href: '/admin/tasks?category=Tax+Audit', icon: Landmark, accent: 'text-blue-600' },
  { key: 'Internal Audit', label: 'Internal Audit', href: '/admin/tasks?category=Internal+Audit', icon: ClipboardList, accent: 'text-emerald-600' },
  { key: 'Stock Audit', label: 'Stock Audit', href: '/admin/tasks?category=Stock+Audit', icon: Boxes, accent: 'text-amber-600' },
  { key: 'GST Audit', label: 'GST Audit', href: '/admin/tasks?category=GST+Audit', icon: Receipt, accent: 'text-cyan-600' },
  { key: 'Concurrent Audit', label: 'Concurrent Audit', href: '/admin/tasks?category=Concurrent+Audit', icon: RefreshCw, accent: 'text-purple-600' },
  { key: 'Bank Audit', label: 'Bank Audit', href: '/admin/tasks?category=Bank+Audit', icon: Banknote, accent: 'text-rose-600' },
  { key: 'Audit Other', label: 'Other', href: '/admin/tasks?category=Audit+Other', icon: MoreHorizontal, accent: 'text-[var(--gray-500)]' },
]

export default function AuditOverviewPage() {
  return (
    <TaskSectionOverview
      title="Audit Overview"
      breadcrumb={['Home', 'Audit', 'Overview']}
      summaryLabel="Audit"
      cards={CARDS}
    />
  )
}
