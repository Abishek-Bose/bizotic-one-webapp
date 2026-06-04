'use client'

/**
 * UserContext — single fetch of /api/auth/me at the dashboard root, exposed
 * to all client components via useUser() and useHasPermission().
 *
 * The user object returned by /api/auth/me already contains a `permissions`
 * array (resolved server-side via getUserPermissions). This avoids per-page
 * permission round trips and gives the UI a synchronous canDo() API.
 *
 * IMPORTANT: server-side route handlers MUST keep calling userHasPermission()
 * — this context is for UI gating only.
 */

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { userCanClient } from '@/lib/permissions'

const UserContext = createContext({ user: null, loading: true, refresh: () => {} })

// Module-scope cache so UserProvider remounts can initialise with the
// last-known user instead of starting from null. Cross-group navigation
// (e.g. /app/clients → /admin/tasks) tears down the entire DashboardShell
// because each route group has its own layout; without this cache, the new
// UserProvider would briefly hold `user=null`, useHasPermission() would
// return false for everything, and every permission-gated sidebar item
// would vanish for ~500ms while /api/auth/me refetched. The cache lives
// for the lifetime of the JS module (one tab); a full reload clears it.
// Server requests get a fresh module instance, so SSR always sees `null`
// and no hydration mismatch is introduced.
let cachedUser = null

export function UserProvider({ children }) {
  const [user, setUser] = useState(cachedUser)
  const [loading, setLoading] = useState(cachedUser === null)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (!res.ok) {
        cachedUser = null
        setUser(null)
      } else {
        const data = await res.json()
        cachedUser = data.user || null
        setUser(cachedUser)
      }
    } catch {
      // Network blip — keep the cached user rather than flashing to null.
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  // Profile updates and permission changes both fire window events; pick them
  // up here so the sidebar / buttons re-evaluate without a hard reload.
  useEffect(() => {
    function onChange() { refresh() }
    window.addEventListener('profile-updated', onChange)
    window.addEventListener('permissions-updated', onChange)
    return () => {
      window.removeEventListener('profile-updated', onChange)
      window.removeEventListener('permissions-updated', onChange)
    }
  }, [refresh])

  return (
    <UserContext.Provider value={{ user, loading, refresh }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  return useContext(UserContext)
}

/**
 * Returns a function `can(key)` that synchronously answers
 * "does the current user have this permission?"
 *
 *   const can = useHasPermission()
 *   {can('deals.create') && <button>Add Deal</button>}
 */
export function useHasPermission() {
  const { user, loading } = useUser()
  return useCallback((key) => {
    // During the initial /api/auth/me fetch, optimistically grant every
    // permission. Otherwise the sidebar renders without permission-gated
    // items (Clients/Deals/Leads/Tasks all carry `permission` props, so the
    // entire CRM section visibly drops to its single non-gated child
    // "Calendar" for the first ~200ms of every page load before snapping
    // back to the full menu). Server-side route handlers still enforce
    // every permission via userHasPermission() — this is UI-only.
    if (loading) return true
    return userCanClient(user, key)
  }, [user, loading])
}
