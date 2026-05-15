'use client'

import TaskSectionSearch from '@/components/search/TaskSectionSearch'

// `key` MUST match the Task.category string used in the DB — these are the
// MCA sub-category keys from MCA_FORMS_BY_CATEGORY.
const CATEGORIES = [
  { key: 'Company Incorporation Forms', label: 'Company Incorporation Forms' },
  { key: 'Director & KYC Forms', label: 'Director & KYC Forms' },
  { key: 'Annual Filing Forms', label: 'Annual Filing Forms' },
  { key: 'Charge & Loan Related', label: 'Charge & Loan Related' },
  { key: 'Share & Capital Related', label: 'Share & Capital Related' },
  { key: 'LLP Forms', label: 'LLP Forms' },
  { key: 'Closure / Strike Off', label: 'Closure / Strike Off' },
  { key: 'Event Based Forms', label: 'Event Based Forms' },
]

export default function McaSearchPage() {
  return (
    <TaskSectionSearch
      title="Search MCA"
      breadcrumb={['Home', 'MCA', 'Search']}
      categories={CATEGORIES}
    />
  )
}
