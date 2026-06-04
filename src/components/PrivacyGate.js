'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { Lock } from 'lucide-react'
import { adminSections, bdmSections, leaderSections, memberSections } from './Sidebar'

const ALL_SECTIONS = [adminSections, bdmSections, leaderSections, memberSections]

// A link is "directly URL-blockable" if hiding its key should stop someone
// who types the URL straight into the address bar. We walk every role's
// sidebar definition (admin's is a superset, but BDM/Leader/Member can have
// role-prefixed twins like /bdm/tasks vs /admin/tasks that all map to the
// same key) and collect every href we can see so a single hide rule covers
// all role-prefixed variants of the same page.
function collectHiddenHrefs(hiddenKeys) {
  const hidden = new Set(hiddenKeys)
  const hrefs = new Set()
  function add(href) { if (typeof href === 'string' && href) hrefs.add(href) }
  function walkLink(link, sectionLabel) {
    const itemKey = `${sectionLabel}::${link.label}`
    if (hidden.has(itemKey)) {
      add(link.href)
      if (Array.isArray(link.children)) for (const c of link.children) add(c.href)
      return
    }
    if (Array.isArray(link.children)) {
      for (const c of link.children) {
        const childKey = `${sectionLabel}::${link.label}::${c.label}`
        if (hidden.has(childKey)) add(c.href)
      }
    }
  }
  for (const sections of ALL_SECTIONS) {
    for (const section of sections) {
      if (hidden.has(section.label)) {
        for (const link of section.links) {
          add(link.href)
          if (Array.isArray(link.children)) for (const c of link.children) add(c.href)
        }
        continue
      }
      for (const link of section.links) walkLink(link, section.label)
    }
  }
  return Array.from(hrefs).map(href => {
    // Parse once so URL match is robust against query-param ordering and
    // encoding quirks ("GSTR1+Filling" vs "GSTR1%20Filling").
    try {
      const u = new URL(href, 'http://_')
      const params = {}
      u.searchParams.forEach((v, k) => { params[k] = v })
      return { pathname: u.pathname, params }
    } catch {
      return { pathname: href, params: {} }
    }
  })
}

function urlMatchesAny(pathname, searchParams, blocked) {
  for (const b of blocked) {
    if (b.pathname !== pathname) continue
    let ok = true
    for (const k of Object.keys(b.params)) {
      if (searchParams.get(k) !== b.params[k]) { ok = false; break }
    }
    if (ok) return true
  }
  return false
}

function AccessDenied({ pathname }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="card max-w-md w-full p-8 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300">
          <Lock size={22} />
        </div>
        <h1 className="mb-2 text-lg font-bold text-[var(--foreground)]">Access denied</h1>
        <p className="mb-1 text-sm text-[var(--gray-500)]">
          This section has been hidden by the administrator.
        </p>
        <p className="mb-6 break-all text-xs text-[var(--gray-500)]">
          <code>{pathname}</code>
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  )
}

// Inner component that consumes useSearchParams(). In Next.js 15+ this hook
// triggers a Suspense boundary during navigation, so we isolate it here and
// fall back to the page content while params re-resolve — otherwise the
// outer page goes blank for ~1s on every route change.
function PrivacyEnforcer({ pathname, blocked, children }) {
  const searchParams = useSearchParams()
  if (urlMatchesAny(pathname, searchParams, blocked)) {
    return <AccessDenied pathname={pathname} />
  }
  return children
}

export default function PrivacyGate({ children }) {
  const pathname = usePathname()
  const [hiddenKeys, setHiddenKeys] = useState(null) // null = not yet loaded

  useEffect(() => {
    let cancelled = false
    function load() {
      fetch('/api/privacy-settings')
        .then(r => r.ok ? r.json() : { hiddenKeys: [] })
        .then(d => { if (!cancelled) setHiddenKeys(d.hiddenKeys || []) })
        .catch(() => { if (!cancelled) setHiddenKeys([]) })
    }
    load()
    const onUpdate = () => load()
    window.addEventListener('privacy-settings-updated', onUpdate)
    return () => { cancelled = true; window.removeEventListener('privacy-settings-updated', onUpdate) }
  }, [])

  const blocked = useMemo(() => {
    if (!hiddenKeys || hiddenKeys.length === 0) return []
    return collectHiddenHrefs(hiddenKeys)
  }, [hiddenKeys])

  // Privacy settings page itself must always render — otherwise admin can't
  // unhide whatever they hid. The API also rejects this key, but defence in
  // depth: re-check here in case someone bypasses the API guard.
  if (pathname === '/admin/privacy-settings') return children

  // While the hidden list is still loading, render normally — better UX than
  // flashing Access Denied for half a second on every nav.
  if (hiddenKeys === null || blocked.length === 0) return children

  // Only the URL-param check needs Suspense; render children as the fallback
  // so navigations don't blank the page.
  return (
    <Suspense fallback={children}>
      <PrivacyEnforcer pathname={pathname} blocked={blocked}>
        {children}
      </PrivacyEnforcer>
    </Suspense>
  )
}
