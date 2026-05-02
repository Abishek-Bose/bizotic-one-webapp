'use client'

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useUser } from './UserContext'

// Auto-generates a breadcrumb from the current URL so every page in the
// shell gets a consistent "Home > Section > Page" trail without having to
// hand-code one. Works for /admin /bdm /leader /member /app spaces.
//
// First segment is the role prefix and is rendered as "Home" linking to
// that role's dashboard. Subsequent segments are pretty-printed (kebab →
// title case, with known acronyms upper-cased). cuid / UUID / numeric
// IDs are rendered as "Details" so URL guids don't leak into the UI.
//
// Pages that need a different label than the URL gives can still wrap
// their content in <PageHeader>; the auto breadcrumb is the default but
// is intentionally minimal so it doesn't fight bespoke page chrome.

const ROLE_DASHBOARDS = {
  admin: '/admin/dashboard',
  'sub-admin': '/admin/dashboard',
  bdm: '/bdm/dashboard',
  team_leader: '/leader/dashboard',
  team_member: '/member/dashboard',
}

const ROLE_PREFIXES = new Set(['admin', 'bdm', 'leader', 'member', 'app'])

const ACRONYMS = new Set(['gst', 'wfh', 'kpi', 'crm', 'hr', 'pdf', 'csv', 'id', 'qr', 'po', 'ppt'])

const HIDE_ON_PATHS = new Set(['/', '/login', '/unauthorized'])

function isLikelyId(segment) {
  if (/^c[a-z0-9]{20,}$/i.test(segment)) return true            // cuid
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment)) return true // uuid
  if (/^\d+$/.test(segment)) return true                        // numeric id
  return false
}

function prettyLabel(segment) {
  if (isLikelyId(segment)) return 'Details'
  return segment
    .split('-')
    .map(w => ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export default function AutoBreadcrumb() {
  const pathname = usePathname()
  const { user } = useUser()

  if (!pathname || HIDE_ON_PATHS.has(pathname)) return null

  const segments = pathname.split('/').filter(Boolean)
  if (segments.length === 0) return null

  const homeHref = user?.role ? ROLE_DASHBOARDS[user.role] : null

  // Strip the role prefix; "Home" stands in for it. /app/* shares space
  // with role pages so it gets the same treatment.
  const hasRolePrefix = ROLE_PREFIXES.has(segments[0])
  const tail = hasRolePrefix ? segments.slice(1) : segments

  // Each crumb gets a cumulative href so clicking a parent navigates up.
  const crumbs = [{ label: 'Home', href: homeHref }]
  let cumulative = hasRolePrefix ? `/${segments[0]}` : ''
  for (let i = 0; i < tail.length; i++) {
    cumulative += `/${tail[i]}`
    const isLast = i === tail.length - 1
    const idLike = isLikelyId(tail[i])
    crumbs.push({
      label: prettyLabel(tail[i]),
      // Last segment is the current page (no link). ID-like segments
      // don't get their own page so we don't link them either.
      href: isLast || idLike ? null : cumulative,
    })
  }

  // Collapse the middle when very deep (> 4 crumbs) so the trail doesn't
  // wrap to 3 lines on phones. Keep first 2 (Home + section) and last 2
  // (parent of current + current); replace everything in between with "…".
  const visible = crumbs.length > 5
    ? [...crumbs.slice(0, 2), { label: '…', href: null, ellipsis: true }, ...crumbs.slice(-2)]
    : crumbs

  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex items-center gap-1 text-xs flex-wrap" style={{ color: 'var(--gray-500)' }}>
        {visible.map((c, i) => {
          const isLast = i === visible.length - 1
          return (
            <li key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={12} style={{ color: 'var(--gray-400)' }} />}
              {c.href ? (
                <Link
                  href={c.href}
                  className="hover:underline transition-colors"
                  style={{ color: 'var(--primary)' }}
                >
                  {c.label}
                </Link>
              ) : (
                <span style={isLast ? { color: 'var(--foreground)', fontWeight: 500 } : undefined}>
                  {c.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
