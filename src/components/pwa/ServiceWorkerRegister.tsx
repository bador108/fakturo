'use client'

import { useEffect } from 'react'
import { captureInstallPrompt } from './installPrompt'

// Zaregistruje service worker (public/sw.js) — umožní instalaci appky a offline stránku.
// Jen v produkci: v dev režimu by cache statických souborů překážela hot reloadu.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (window.fakturoDesktop) return
    captureInstallPrompt()
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    const register = () => navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(err => {
      console.warn('Service worker se nepodařilo zaregistrovat', err)
    })
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])
  return null
}
