'use client'

import { useEffect, useState } from 'react'
import NextTopLoader from 'nextjs-toploader'
import { useTheme } from './ThemeProvider'

function readPrimary() {
  if (typeof window === 'undefined') return { color: '#14B8A6', rgb: '20, 184, 166' }
  const styles = getComputedStyle(document.documentElement)
  const color = styles.getPropertyValue('--primary').trim() || '#E41F07'
  const rgb = styles.getPropertyValue('--primary-rgb').trim() || '228, 31, 7'
  return { color, rgb }
}

export default function ThemedTopLoader() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [{ color, rgb }, setPrimary] = useState({ color: '#14B8A6', rgb: '20, 184, 166' })

  useEffect(() => {
    setPrimary(readPrimary())

    const observer = new MutationObserver(() => setPrimary(readPrimary()))
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    })

    return () => observer.disconnect()
  }, [])

  const shadow = isDark
    ? `0 0 14px rgba(${rgb}, 0.9), 0 0 8px rgba(${rgb}, 0.7)`
    : `0 0 10px rgba(${rgb}, 0.6), 0 0 5px rgba(${rgb}, 0.4)`

  return (
    <NextTopLoader
      key={`${color}-${isDark ? 'd' : 'l'}`}
      color={color}
      initialPosition={0.08}
      crawlSpeed={200}
      height={3}
      crawl={true}
      showSpinner={false}
      easing="ease"
      speed={200}
      shadow={shadow}
      zIndex={9999}
    />
  )
}
