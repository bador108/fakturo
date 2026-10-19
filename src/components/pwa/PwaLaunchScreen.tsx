'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { isStandalone } from './installPrompt'
import { LaunchBrand } from './LaunchBrand'

/** Decorative launch cover. Never intercepts input or waits on an external request. */
export function PwaLaunchScreen() {
  const t = useTranslations('common')
  const [visible, setVisible] = useState(true)
  const [standalone, setStandalone] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!isStandalone()) { setVisible(false); return }
    setStandalone(true)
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
    const checkReady = () => {
      clearTimeout(readyTimer)
      if (dismissed || isLoading()) return
      // Fast starts get a brief reveal; slow starts incur no extra delay.
      readyTimer = setTimeout(() => { if (!isLoading()) dismiss() }, Math.max(0, 650 - performance.now()))
    }
    const observer = new MutationObserver(checkReady)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style'] })
    const failsafe = setTimeout(dismiss, 7500)
    checkReady()
    return () => {
      observer.disconnect()
      clearTimeout(readyTimer)
      clearTimeout(removeTimer)
      clearTimeout(failsafe)
    }
  }, [])

  if (!visible) return null
  return (
    <div className="pwa-launch" data-standalone={standalone} data-leaving={leaving} aria-hidden="true">
      <LaunchBrand label={t('loading')} />
    </div>
  )
}

/** This outer boundary also covers the dashboard's asynchronous account layout. */
export function PwaRouteLoading() {
  const t = useTranslations('common')
  return (
    <div className="pwa-route-loading" data-pwa-loading role="status" aria-live="polite" aria-busy="true">
      <LaunchBrand label={t('loading')} />
    </div>
  )
}
