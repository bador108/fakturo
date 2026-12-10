'use client'

import { motion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  delay?: number
}

const MARGIN = 80

/**
 * Jemný fade+slide při vjezdu do viewportu — viz CLAUDE.md .reveal animace.
 * V HTML ze serveru je obsah plně viditelný (žádné opacity:0). Schovat se může až po hydrataci,
 * a jen blok, který je pod viditelnou částí stránky; ten se pak při scrollu plynule objeví.
 * Blok, který uživatel přeskočí (kotva, klávesa End), se zobrazí také, takže nezůstane skrytý.
 */
export function Reveal({ children, delay = 0 }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [armed, setArmed] = useState(false)
  const [shown, setShown] = useState(false)

  useLayoutEffect(() => {
    const el = ref.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - MARGIN) setArmed(true)
  }, [])

  useEffect(() => {
    if (!armed || shown) return
    let frame = 0
    const check = () => {
      frame = 0
      const el = ref.current
      if (el && el.getBoundingClientRect().top <= window.innerHeight - MARGIN) setShown(true)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check) }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    check()
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [armed, shown])

  const hidden = armed && !shown
  return (
    <motion.div
      ref={ref}
      initial={false}
      animate={hidden ? { opacity: 0, y: 20 } : { opacity: 1, y: 0 }}
      transition={hidden ? { duration: 0 } : { duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}
