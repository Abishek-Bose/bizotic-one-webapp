'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// A device screenshot that scrubs *inside* its screen as the frame travels
// through the viewport — the dashboard appears to scroll within the laptop /
// phone, the signature parallax move from the cinematic reference.
//
// The image is rendered taller than the screen (overscan%) so there is content
// to reveal; GSAP pans it from top-aligned to bottom-aligned (plus a hair of
// scale) tied to scroll. Honours prefers-reduced-motion (renders a static,
// top-aligned screenshot).
//
// Props: { src, alt, overscan=42 }  — overscan is the extra image height in %.
export default function ScrollScreen({ src, alt, overscan = 42 }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return

    // Pan distance (as a % of the image's own height) that aligns its bottom
    // edge with the screen's bottom: overscan / (100 + overscan).
    const pan = -(overscan / (100 + overscan)) * 100

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { yPercent: 0, scale: 1.04 },
        {
          yPercent: pan,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: el.parentElement, // the fixed-size screen area
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1,
          },
        }
      )
    })
    return () => ctx.revert()
  }, [overscan])

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      className="block w-full origin-top object-cover object-top will-change-transform"
      style={{ height: `${100 + overscan}%` }}
      draggable={false}
      loading="lazy"
    />
  )
}
