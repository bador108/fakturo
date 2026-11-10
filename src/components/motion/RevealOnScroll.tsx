'use client'

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

// Jednorázové jemné objevení při posouvání (opacity + posun o 10 px, 520 ms, ease-out).
// Obsah je v HTML viditelný vždy: skryje se až v prohlížeči, a jen když je pod spodním okrajem okna,
// takže bez JS, pro vyhledávače i při omezeném pohybu (prefers-reduced-motion) se nic neschová.
// Mění se jen opacity a transform, rozměry zůstávají, takže nevzniká posun rozvržení (CLS).
export function RevealOnScroll({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight) return
    el.classList.add('fk-reveal-pending')
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return
      el.classList.add('fk-reveal-in')
      el.classList.remove('fk-reveal-pending')
      io.disconnect()
    }, { rootMargin: '0px 0px -10% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={className} style={style}>{children}</div>
}
