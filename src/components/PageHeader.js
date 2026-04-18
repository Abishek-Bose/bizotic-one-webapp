'use client'

import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

// Combined breadcrumb + page title + optional record count badge.
//
// Breadcrumb items can be either a string or { label, href } object. Strings
// render as plain text; objects render as clickable links. "Home" and
// "Dashboard" strings auto-link to the current role's dashboard.
//
// Usage:
//   <PageHeader
//     breadcrumb={['Home', 'CRM', 'Clients']}
//     title="Clients"
//     count={total}
//   />
//
//   <PageHeader
//     breadcrumb={['Home', { label: 'Deals', href: '/admin/deals' }, 'New Deal']}
//     title="New Deal"
//   />

const ROLE_DASHBOARDS = {
  admin: '/admin/dashboard',
  bdm: '/bdm/dashboard',
  leader: '/leader/dashboard',
  member: '/member/dashboard',
}

// String labels that auto-link to the role's dashboard when non-terminal.
const AUTO_DASHBOARD_LABELS = new Set(['Home', 'Dashboard'])

function getHomeHref(pathname) {
  const segment = pathname?.split('/')[1]
  return ROLE_DASHBOARDS[segment] || null
}

export default function PageHeader({ breadcrumb = [], title, count, children }) {
  const pathname = usePathname()
  const homeHref = getHomeHref(pathname)

  return (
    <div>
      {breadcrumb.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-1">
          <ol className="flex items-center gap-1 text-xs text-[var(--gray-500)]">
            {breadcrumb.map((item, i) => {
              const isObject = typeof item === 'object' && item !== null
              const label = isObject ? item.label : item
              const isLast = i === breadcrumb.length - 1
              const explicitHref = isObject ? item.href : null
              const autoHref = homeHref && AUTO_DASHBOARD_LABELS.has(label) ? homeHref : null
              const href = !isLast ? (explicitHref || autoHref) : null
              return (
                <li key={i} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight size={12} className="text-[var(--gray-400)]" />}
                  {href ? (
                    <Link
                      href={href}
                      className="cursor-pointer text-[var(--primary)] hover:underline transition-colors"
                    >
                      {label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'text-[var(--foreground)] font-medium' : ''}>
                      {label}
                    </span>
                  )}
                </li>
              )
            })}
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
