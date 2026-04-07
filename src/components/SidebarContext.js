'use client'

import { createContext, useContext, useState, useEffect } from 'react'

const SidebarContext = createContext({ collapsed: false, hidden: false, toggleCollapsed: () => {} })

export function SidebarProvider({ children }) {
  const [collapsed, setCollapsed] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('bizotic-sidebar-collapsed')
    if (saved === 'true') setCollapsed(true)

    // Restore layout from customizer
    try {
      const cs = localStorage.getItem('bizotic-customizer')
      if (cs) {
        const { layout } = JSON.parse(cs)
        if (layout === 'mini') setCollapsed(true)
        if (layout === 'hidden') setHidden(true)
      }
    } catch {}

    function handleLayout(e) {
      const ly = e.detail
      if (ly === 'default') { setCollapsed(false); setHidden(false) }
      else if (ly === 'mini' || ly === 'hover') { setCollapsed(true); setHidden(false) }
      else if (ly === 'hidden') { setHidden(true); setCollapsed(false) }
      else if (ly === 'fullwidth') { setCollapsed(false); setHidden(false) }
    }
    window.addEventListener('theme-layout', handleLayout)
    return () => window.removeEventListener('theme-layout', handleLayout)
  }, [])

  function toggleCollapsed() {
    setCollapsed(prev => {
      const next = !prev
      localStorage.setItem('bizotic-sidebar-collapsed', String(next))
      return next
    })
  }

  return (
    <SidebarContext.Provider value={{ collapsed, hidden, toggleCollapsed }}>
      {children}
    </SidebarContext.Provider>
  )
}

export function useSidebar() {
  return useContext(SidebarContext)
}
