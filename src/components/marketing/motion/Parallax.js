'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Cinematic parallax wrapper. Scrubs scale + vertical drift on its inner element
// as the wrapper passes through the viewport. Put a plain <img> inside for hero
// and feature imagery. Honours reduced-motion (no transform).
// Props: { children, className='' }
export default function Parallax({ children, className = '' }) {
  const wrapRef = useRef(null)
  const innerRef = useRef(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const inner = innerRef.current
    if (!wrap || !inner) return

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        inner,
        { scale: 1.35, yPercent: 12 },
        {
          scale: 1,
          yPercent: -12,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1,
          },
        }
      )
    }, wrap)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={wrapRef} className={`overflow-hidden ${className}`}>
      <div ref={innerRef} className="h-full w-full will-change-transform">
        {children}
      </div>
    </div>
  )
}
