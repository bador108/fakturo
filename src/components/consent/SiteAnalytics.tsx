'use client'

import { useEffect, useState } from 'react'
import Script from 'next/script'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { COUNTRY_CHOSEN_EVENT, readCookie } from '@/components/i18n/useCountry'
import { COUNTRY_COOKIE } from '@/lib/countries'
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'
import { GA_ID, analyticsPath, trackAnalyticsPageView } from '@/lib/analytics/product-events'
import {
  OPEN_COOKIE_SETTINGS, clearAnalyticsCookies, isPrivatePath, readConsent, writeConsent, type Consent,
} from './consent'

// No document tokens, customer names, IDs, search parameters or hashes in analytics.
function redact(event: BeforeSendEvent): BeforeSendEvent | null {
  const path = analyticsPath(event.url)
  return path ? { ...event, url: `https://fakturo.online${path}` } : null
}

// Měření návštěvnosti: Vercel Web Analytics (bez cookies) běží vždy, Google Analytics jen se souhlasem.
// Lišta se ukáže jen tehdy, když je GA nastavené — bez něj není k čemu dávat souhlas.
export function SiteAnalytics() {
  const t = useTranslations('consent')
  const pathname = usePathname() ?? '/'
  const [consent, setConsent] = useState<Consent | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const saved = readConsent()
    setConsent(saved)
    const reopen = () => setOpen(true)
    // Marketing pages work before a country is selected. Only the invoice
    // generator lets its first-use country dialog finish before offering consent.
    function offerWhenReady() {
      setOpen(Boolean(GA_ID && !readConsent() && (pathname !== '/faktura-online-zdarma' || readCookie(COUNTRY_COOKIE))))
    }
    offerWhenReady()
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen)
    window.addEventListener(COUNTRY_CHOSEN_EVENT, offerWhenReady)
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen)
      window.removeEventListener(COUNTRY_CHOSEN_EVENT, offerWhenReady)
    }
  }, [pathname])

  function choose(value: Consent) {
    writeConsent(value)
    setOpen(false)
    if (value === 'denied' && consent === 'granted') {
      // Už načtené GA se nedá vypnout jinak než novým načtením stránky.
      clearAnalyticsCookies()
      location.reload()
      return
    }
    setConsent(value)
  }

  const privatePage = isPrivatePath(pathname)

  useEffect(() => {
    if (consent === 'granted' && !privatePage) trackAnalyticsPageView()
  }, [consent, pathname, privatePage])

  return (
    <>
      {!privatePage && <Analytics beforeSend={redact} />}

      {GA_ID && consent === 'granted' && !privatePage && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        </>
      )}

      {GA_ID && open && !privatePage && (
        <div
          role="dialog"
          aria-label={t('settings')}
          // Phone: a compact bar that leaves the right corner to Faktík, so neither choice is covered.
          className="fixed left-3 right-[64px] bottom-[max(12px,env(safe-area-inset-bottom))] z-[60] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.04),0_16px_40px_rgba(0,0,0,0.10)] animate-[cookie-in_0.5s_cubic-bezier(0.16,1,0.3,1)_both] sm:inset-x-auto sm:left-6 sm:bottom-6 sm:w-[380px] sm:p-5"
        >
          <p className="hidden text-[15px] font-semibold tracking-[-0.01em] text-slate-900 sm:block">{t('title')}</p>
          <p className="text-[13px] leading-snug text-slate-600 sm:mt-1.5 sm:text-sm sm:leading-relaxed">
            <span className="font-semibold text-slate-900 sm:hidden">{t('title')}: </span>
            {t('text')}{' '}
            <Link href="/gdpr#cookies" className="text-slate-900 underline underline-offset-2 hover:opacity-70">{t('more')}</Link>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-4">
            <button
              type="button"
              onClick={() => choose('denied')}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-50 sm:px-4 sm:py-2.5"
            >
              {t('deny')}
            </button>
            <button
              type="button"
              onClick={() => choose('granted')}
              className="min-h-[44px] rounded-xl bg-brand px-3 py-2 text-sm font-medium text-white transition hover:bg-brand-dark sm:px-4 sm:py-2.5"
            >
              {t('allow')}
            </button>
          </div>
        </div>
      )}
    </>
  )
}

// Odkaz do patičky — souhlas musí jít odvolat stejně snadno, jako se dává.
export function CookieSettingsLink({ style, className }: { style?: React.CSSProperties; className?: string }) {
  const t = useTranslations('consent')
  if (!GA_ID) return null
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))}
      style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', ...style }}
      className={className}
    >
      {t('settings')}
    </button>
  )
}
