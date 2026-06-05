'use client'

import { ReactLenis, useLenis } from 'lenis/react'
import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Bridges Lenis' RAF loop into GSAP ScrollTrigger so scrub/once triggers stay
// in sync with the smoothed scroll position.
function LenisGsapBridge() {
  const lenis = useLenis(() => ScrollTrigger.update())
  useEffect(() => {
    if (lenis) ScrollTrigger.refresh()
  }, [lenis])
  return null
}

export default function SmoothScroll({ children }) {
  return (
    <ReactLenis root options={{ lerp: 0.08, duration: 1.2, smoothWheel: true }}>
      <LenisGsapBridge />
      {children}
    </ReactLenis>
  )
}
