'use client'

import { useEffect, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { isStandalone } from './installPrompt'
import { LaunchBrand } from './LaunchBrand'
import { launchTagline } from './launch-copy'

const INTRO_REVEAL_MS = 1500

/** Decorative launch cover. Never intercepts input or waits on an external request. */
export function PwaLaunchScreen() {
  const locale = useLocale()
  const coverRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [standalone, setStandalone] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!isStandalone()) { setVisible(false); return }
    setStandalone(true)
    const mountedAt = performance.now()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let readyTimer: ReturnType<typeof setTimeout> | undefined
    let removeTimer: ReturnType<typeof setTimeout> | undefined
    let dismissed = false
    const dismiss = () => {
      if (dismissed) return
      dismissed = true
      observer.disconnect()
      setLeaving(true)
      removeTimer = setTimeout(() => setVisible(false), 260)
    }
    const isLoading = () => Array.from(document.querySelectorAll('[data-pwa-loading]'))
      .some(node => node.getClientRects().length > 0)
    const introElapsed = () => {
      const stem = coverRef.current?.getAnimations?.({ subtree: true })
        .find(animation => 'animationName' in animation && animation.animationName === 'pwa-intro-stem')
      return typeof stem?.currentTime === 'number' ? stem.currentTime : performance.now() - mountedAt
    }
    const checkReady = () => {
      if (dismissed) return
      if (isLoading() || motion.matches) {
        clearTimeout(readyTimer)
        readyTimer = undefined
        if (isLoading()) return
      }
      if (readyTimer !== undefined) return
      // Count the actual CSS animation, not server/network time before first paint.
      const remaining = motion.matches ? 0 : Math.max(0, INTRO_REVEAL_MS - introElapsed())
      readyTimer = setTimeout(() => {
        readyTimer = undefined
        if (isLoading()) return
        // CSS timelines can start a frame after the standalone attribute commits.
        if (!motion.matches && introElapsed() < INTRO_REVEAL_MS) { checkReady(); return }
        dismiss()
      }, remaining)
    }
    const observer = new MutationObserver(checkReady)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style'] })
    const failsafe = setTimeout(dismiss, 7500)
    const firstFrame = requestAnimationFrame(checkReady)
    motion.addEventListener('change', checkReady)
    return () => {
      observer.disconnect()
      clearTimeout(readyTimer)
      clearTimeout(removeTimer)
      clearTimeout(failsafe)
      cancelAnimationFrame(firstFrame)
      motion.removeEventListener('change', checkReady)
    }
  }, [])

  if (!visible) return null
  return (
    <div ref={coverRef} className="pwa-launch" data-standalone={standalone} data-leaving={leaving} aria-hidden="true">
      <LaunchBrand tagline={launchTagline(locale)} animated idPrefix="pwa-intro" />
    </div>
  )
}

/** This outer boundary also covers the dashboard's asynchronous account layout. */
export function PwaRouteLoading() {
  const t = useTranslations('common')
  const locale = useLocale()
  return (
    <div className="pwa-route-loading" data-pwa-loading role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t('loading')}</span>
      <LaunchBrand tagline={launchTagline(locale)} idPrefix="pwa-route" />
    </div>
  )
}
