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

export function UserProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/auth/me')
      if (!res.ok) { setUser(null); return }
      const data = await res.json()
      setUser(data.user || null)
    } catch {
      setUser(null)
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
  const { user } = useUser()
  return useCallback((key) => userCanClient(user, key), [user])
}
