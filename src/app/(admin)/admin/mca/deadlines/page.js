'use client'

import { useState, useEffect } from 'react'
import { CalendarClock } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'
import { useToast } from '@/components/Toast'
import { MCA_FORMS_BY_CATEGORY } from '@/components/mca/CompanyIncorporationFields'

// Admin config page: set a filing deadline for each MCA form. The New Task
// form pre-fills an MCA task's deadline from here once a form is picked.
export default function McaFormDeadlinesPage() {
  // Map keyed by `${category}|${form}` → 'YYYY-MM-DD'.
  const [deadlines, setDeadlines] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState('')
  const toast = useToast()

  useEffect(() => {
    fetch('/api/mca-form-deadlines')
      .then(r => r.json())
      .then(d => {
        const map = {}
        for (const row of d.deadlines || []) {
          map[`${row.category}|${row.form}`] = row.deadline ? String(row.deadline).slice(0, 10) : ''
        }
        setDeadlines(map)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function save(category, form, value) {
    const key = `${category}|${form}`
    setDeadlines(prev => ({ ...prev, [key]: value }))
    setSavingKey(key)
    try {
      const res = await fetch('/api/mca-form-deadlines', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, form, deadline: value || null }),
      })
      if (res.ok) toast.success(value ? 'Deadline saved' : 'Deadline cleared')
      else toast.error('Failed to save deadline')
    } catch {
      toast.error('Network error')
    } finally {
      setSavingKey('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'MCA', 'Form Deadlines']} title="MCA Form Deadlines" />

      <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
        <CalendarClock size={15} className="mt-0.5 shrink-0" />
        <span>
          Set a filing deadline for each MCA form. When a task is created for that form,
          its deadline field pre-fills from here (and stays editable).
        </span>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-[var(--gray-500)]">Loading…</div>
      ) : (
        <div className="space-y-4">
          {Object.entries(MCA_FORMS_BY_CATEGORY).map(([category, forms]) => (
            <div key={category} className="card overflow-hidden">
              <div className="border-b border-[var(--card-border)] bg-[var(--background)] px-4 py-2.5 text-sm font-bold text-[var(--foreground)]">
                {category}
              </div>
              <div className="divide-y divide-[var(--card-border)]">
                {forms.map(form => {
                  const key = `${category}|${form}`
                  return (
                    <div
                      key={form}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="text-sm text-[var(--foreground)]">{form}</span>
                      <DateInput
                        value={deadlines[key] || ''}
                        onChange={e => save(category, form, e.target.value)}
                        disabled={savingKey === key}
                        className="form-input sm:w-48"
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
