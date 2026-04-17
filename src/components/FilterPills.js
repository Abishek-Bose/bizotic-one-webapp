// Visual pill/tab filter buttons replacing plain <select> dropdowns.
//
// Usage:
//   <FilterPills
//     value={statusFilter}
//     onChange={setStatusFilter}
//     options={[
//       { value: '', label: 'All' },
//       { value: 'ACTIVE', label: 'Active' },
//       { value: 'INACTIVE', label: 'Inactive' },
//     ]}
//   />

export default function FilterPills({ value, onChange, options = [] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(opt => {
        const active = value === opt.value
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              active
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'bg-[var(--card-bg)] text-[var(--gray-500)] border border-[var(--card-border)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] hover:border-[var(--primary)]'
            }`}
          >
            {opt.label}
            {opt.count !== undefined && (
              <span className={`ml-1.5 ${active ? 'opacity-80' : 'opacity-60'}`}>
                ({opt.count})
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
