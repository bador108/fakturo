'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'
import {
  OPEN_COOKIE_SETTINGS, clearAnalyticsCookies, isPrivatePath, readConsent, writeConsent, type Consent,
} from './consent'

// ID měření je veřejné (stojí v kódu každé stránky), proto může být přímo tady; env ho jen přepíše.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-9EVBD9KGW0'

// Token z veřejného odkazu na fakturu se nesmí dostat do statistik.
function redact(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: event.url.replace(/\/f\/[^/?#]+/, '/f/[token]') }
}

// Měření návštěvnosti: Vercel Web Analytics (bez cookies) běží vždy, Google Analytics jen se souhlasem.
// Lišta se ukáže jen tehdy, když je GA nastavené — bez něj není k čemu dávat souhlas.
export function SiteAnalytics() {
  const pathname = usePathname() ?? '/'
  const [consent, setConsent] = useState<Consent | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const saved = readConsent()
    setConsent(saved)
    if (GA_ID && !saved) setOpen(true)
    const reopen = () => setOpen(true)
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen)
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen)
  }, [])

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

  return (
    <>
      <Analytics beforeSend={redact} />

      {GA_ID && consent === 'granted' && !privatePage && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}

      {GA_ID && open && !privatePage && (
        <div
          role="dialog"
          aria-label="Nastavení cookies"
          className="fixed inset-x-4 bottom-4 z-[60] sm:inset-x-auto sm:left-6 sm:bottom-6 sm:w-[380px] rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04),0_16px_40px_rgba(0,0,0,0.10)] animate-[cookie-in_0.5s_cubic-bezier(0.16,1,0.3,1)_both]"
        >
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">Cookies</p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Návštěvnost webu měříme přes Google Analytics. Spustíme ho jen s tvým souhlasem, bez něj všechno funguje stejně.{' '}
            <Link href="/gdpr#cookies" className="text-slate-900 underline underline-offset-2 hover:opacity-70">Víc informací</Link>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => choose('denied')}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-slate-50"
            >
              Odmítnout
            </button>
            <button
              type="button"
              onClick={() => choose('granted')}
              className="rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-dark"
            >
              Povolit
            </button>
          </div>
        </div>
      )}
    </>
  )
}

// Odkaz do patičky — souhlas musí jít odvolat stejně snadno, jako se dává.
export function CookieSettingsLink({ style, className }: { style?: React.CSSProperties; className?: string }) {
  if (!GA_ID) return null
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))}
      style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', ...style }}
      className={className}
    >
      Nastavení cookies
    </button>
  )
}
