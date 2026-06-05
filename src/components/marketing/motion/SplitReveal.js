'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(SplitText, ScrollTrigger)

// Per-character headline reveal. Splits text into chars and tumbles them up into
// place on first scroll into view (once:true). Waits for document.fonts.ready so
// the serif metrics are correct before measuring. Respects reduced-motion by
// skipping the animation entirely.
// Props: { children, className='', as='div', stagger=0.02, duration=0.9, start='top 88%' }
export default function SplitReveal({
  children,
  className = '',
  as: Tag = 'div',
  stagger = 0.02,
  duration = 0.9,
  start = 'top 88%',
}) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return

    let split = null
    let tween = null

    const run = () => {
      if (!ref.current) return
      split = new SplitText(el, { type: 'chars,words' })
      gsap.set(el, { perspective: 600 })
      tween = gsap.from(split.chars, {
        yPercent: 100,
        opacity: 0,
        rotateX: -40,
        transformOrigin: '0% 50% -40',
        ease: 'power3.out',
        duration,
        stagger,
        scrollTrigger: { trigger: el, start, once: true },
      })
    }

    const fonts = document.fonts
    if (fonts && fonts.ready) fonts.ready.then(run)
    else run()

    return () => {
      if (tween && tween.scrollTrigger) tween.scrollTrigger.kill()
      if (tween) tween.kill()
      if (split) split.revert()
    }
  }, [duration, stagger, start])

  const Element = Tag
  return (
    <Element ref={ref} className={className}>
      {children}
    </Element>
  )
}
