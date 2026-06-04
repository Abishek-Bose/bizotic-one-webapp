'use client'

import { useState, useEffect } from 'react'
import Select from '@/components/Select'
import { BILLING_FREQUENCY_LABEL } from '@/lib/billingFrequency'

// Category + dependent Service (+ Billing-frequency) pickers for the task forms.
//
// - Category options come from the Item Catalog (`/api/items/categories`).
// - Selecting a category loads the services in it (Items with type="service")
//   and reveals a second dropdown. A task can only be created once a service
//   is picked — UNLESS the category genuinely has no services, in which case
//   the service field is optional so those categories aren't a dead-end.
// - If the chosen service item has auto-billing enabled, a third "Billing
//   Frequency" dropdown appears (limited to that item's allowed cadences) and
//   is required — that cadence drives the recurring schedule started when the
//   task is completed.
// - When `lockedCategory` is set (a category-scoped view such as MCA / Income
//   Tax reached via ?category=…), the category is fixed and shown read-only;
//   only the service picker is interactive.
//
// Controlled component: the parent owns category / service / billingFrequency
// strings (submitted to /api/tasks) and is notified via the on*Change callbacks.
export default function CategoryServiceSelect({
  category,
  service,
  billingFrequency = '',
  onCategoryChange,
  onServiceChange,
  onBillingFrequencyChange = () => {},
  lockedCategory = '',
  className = 'form-input w-full',
  // When true, each control is wrapped in a labelled <div> (matches the
  // leader/member form layout). When false, bare controls flow as grid
  // items (matches the admin/bdm placeholder-based grid).
  labels = false,
}) {
  const [categories, setCategories] = useState([])
  const [services, setServices] = useState([])
  const [loadingServices, setLoadingServices] = useState(false)

  // Item categories — loaded once.
  useEffect(() => {
    fetch('/api/items/categories')
      .then(r => r.json())
      .then(d => setCategories(d.categories || []))
      .catch(() => {})
  }, [])

  // Resolve the active category to its catalog id, then load its services.
  const activeCategory = lockedCategory || category
  useEffect(() => {
    const cat = categories.find(c => c.name === activeCategory)
    if (!cat) { setServices([]); return }
    let cancelled = false
    setLoadingServices(true)
    fetch(`/api/items?categoryId=${cat.id}&type=service&limit=200`)
      .then(r => r.json())
      .then(d => { if (!cancelled) setServices(d.items || []) })
      .catch(() => { if (!cancelled) setServices([]) })
      .finally(() => { if (!cancelled) setLoadingServices(false) })
    return () => { cancelled = true }
  }, [activeCategory, categories])

  const categoryControl = lockedCategory ? (
    <input
      value={lockedCategory}
      readOnly
      className={`${className} bg-[var(--background)] text-[var(--gray-500)] dark:bg-[var(--card-bg)]/50`}
    />
  ) : (
    <Select
      required
      value={category}
      onChange={e => { onCategoryChange(e.target.value); onServiceChange('') }}
      className={className}
    >
      <option value="">Select Category</option>
      {/* Preserve a legacy/free-text category that isn't in the catalog (e.g.
          when editing an older task) so editing doesn't silently blank it. */}
      {category && !categories.some(c => c.name === category) && (
        <option value={category}>{category}</option>
      )}
      {categories.map(c => (
        <option key={c.id} value={c.name}>{c.name}</option>
      ))}
    </Select>
  )

  // Service picker — only once a category is active. Required when the
  // category has services; a soft, optional placeholder otherwise.
  const serviceControl = !activeCategory ? null : services.length > 0 ? (
    <Select
      required
      value={service || ''}
      onChange={e => { onServiceChange(e.target.value); onBillingFrequencyChange('') }}
      className={className}
    >
      <option value="">Select Service</option>
      {service && !services.some(s => s.name === service) && (
        <option value={service}>{service}</option>
      )}
      {services.map(s => (
        <option key={s.id} value={s.name}>{s.name}</option>
      ))}
    </Select>
  ) : (
    <Select disabled value="" className={className}>
      <option value="">{loadingServices ? 'Loading services…' : 'No services in this category'}</option>
    </Select>
  )

  // Billing-frequency picker — only when the chosen service item opts into
  // auto-billing and offers cadences. Required so the recurring schedule has a
  // cadence when the task completes.
  const selectedItem = services.find(s => s.name === service)
  const freqOptions = (selectedItem?.autoBillEnabled && Array.isArray(selectedItem.autoBillFrequencies))
    ? selectedItem.autoBillFrequencies
    : []
  const frequencyControl = freqOptions.length > 0 ? (
    <Select
      required
      value={billingFrequency || ''}
      onChange={e => onBillingFrequencyChange(e.target.value)}
      className={className}
    >
      <option value="">Billing Frequency</option>
      {freqOptions.map(f => (
        <option key={f} value={f}>{BILLING_FREQUENCY_LABEL[f] || f}</option>
      ))}
    </Select>
  ) : null

  if (labels) {
    return (
      <>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Category *</label>
          {categoryControl}
        </div>
        {serviceControl && (
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Service{services.length > 0 ? ' *' : ''}</label>
            {serviceControl}
          </div>
        )}
        {frequencyControl && (
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Billing Frequency *</label>
            {frequencyControl}
          </div>
        )}
      </>
    )
  }

  return (
    <>
      {categoryControl}
      {serviceControl}
      {frequencyControl}
    </>
  )
}
