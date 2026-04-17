import { ChevronRight } from 'lucide-react'

// Combined breadcrumb + page title + optional record count badge.
//
// Usage:
//   <PageHeader
//     breadcrumb={['Home', 'CRM', 'Clients']}
//     title="Clients"
//     count={total}
//   />
//
// Or with children (action buttons) on the right:
//   <PageHeader breadcrumb={...} title="Tasks" count={50}>
//     <ExportButton ... />
//     <button className="btn btn-primary">+ Create</button>
//   </PageHeader>

export default function PageHeader({ breadcrumb = [], title, count, children }) {
  return (
    <div>
      {breadcrumb.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-1">
          <ol className="flex items-center gap-1 text-xs text-[var(--gray-500)]">
            {breadcrumb.map((item, i) => (
              <li key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight size={12} className="text-[var(--gray-400)]" />}
                <span className={i === breadcrumb.length - 1 ? 'text-[var(--foreground)] font-medium' : ''}>
                  {item}
                </span>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-[var(--foreground)]">{title}</h1>
          {count !== undefined && count !== null && (
            <span
              className="inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
              style={{ background: 'var(--primary)', minWidth: 28 }}
            >
              {count}
            </span>
          )}
        </div>
        {children && (
          <div className="flex flex-wrap items-center gap-2">
            {children}
          </div>
        )}
      </div>
    </div>
  )
}
