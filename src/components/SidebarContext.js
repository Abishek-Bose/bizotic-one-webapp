'use client'

import { createContext, useContext, useState, useEffect } from 'react'

const SidebarContext = createContext({ collapsed: false, hidden: false, rightCollapsed: false, toggleCollapsed: () => {}, toggleRightCollapsed: () => {} })

export function SidebarProvider({ children }) {
  const [collapsed, setCollapsed] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [rightCollapsed, setRightCollapsed] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('bizotic-sidebar-collapsed')
    if (saved === 'true') setCollapsed(true)
    const savedRight = localStorage.getItem('bizotic-right-sidebar-collapsed')
    if (savedRight === 'true') setRightCollapsed(true)

    // Restore layout from customizer
    try {
      const cs = localStorage.getItem('bizotic-customizer')
      if (cs) {
        const { layout } = JSON.parse(cs)
        if (layout === 'mini' || layout === 'hover') setCollapsed(true)
        if (layout === 'hidden' || layout === 'fullwidth') setHidden(true)
      }
    } catch {}

    function handleLayout(e) {
      const ly = e.detail
      // default → sidebar fully visible, content offset by sidebar width
      // mini / hover → collapsed icon-rail, hover expands overlay (handled in Sidebar)
      // hidden / fullwidth → sidebar hidden entirely, content takes full width
      if (ly === 'default') { setCollapsed(false); setHidden(false) }
      else if (ly === 'mini' || ly === 'hover') { setCollapsed(true); setHidden(false) }
      else if (ly === 'hidden' || ly === 'fullwidth') { setHidden(true); setCollapsed(false) }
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

  function toggleRightCollapsed() {
    setRightCollapsed(prev => {
      const next = !prev
      localStorage.setItem('bizotic-right-sidebar-collapsed', String(next))
      return next
    })
  }

  return (
    <SidebarContext.Provider value={{ collapsed, hidden, rightCollapsed, toggleCollapsed, toggleRightCollapsed }}>
      {children}
    </SidebarContext.Provider>
  )
}

export function useSidebar() {
  return useContext(SidebarContext)
}
