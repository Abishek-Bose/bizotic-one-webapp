import { ChevronRight } from 'lucide-react'

// Usage: <Breadcrumb items={['Home', 'CRM', 'Tasks']} />
// Last item renders as the active/current page (no link, darker text).
export default function Breadcrumb({ items = [] }) {
  if (items.length === 0) return null
  return (
    <nav aria-label="Breadcrumb" className="mb-1">
      <ol className="flex items-center gap-1 text-xs text-[var(--gray-500)]">
        {items.map((item, i) => {
          const isLast = i === items.length - 1
          return (
            <li key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={12} className="text-[var(--gray-400)]" />}
              <span className={isLast ? 'text-[var(--foreground)] font-medium' : ''}>
                {item}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
