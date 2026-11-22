import type { Metadata, Viewport } from 'next'
import { DM_Sans } from 'next/font/google'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { isIndexableLocale } from '@/lib/seo/indexable-locales'
import { pick } from '@/i18n/messages'
import { LOCALE_DEFAULT_COUNTRY, COUNTRIES } from '@/lib/countries'
import { ToastProvider } from '@/components/Toast'
import { ConfirmDialogProvider } from '@/components/ui/confirm-dialog'
import { CursorPreferenceLoader } from '@/components/CursorPreferenceLoader'
import { SiteAnalytics } from '@/components/consent/SiteAnalytics'
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister'
import { PwaLaunchScreen } from '@/components/pwa/PwaLaunchScreen'
import { PWA_LAUNCH_CSS } from '@/components/pwa/launch-style'
import { startupImages } from '@/components/pwa/startup-images'
import { CountryChooser } from '@/components/i18n/CountryChooser'
import { FaktikMount } from '@/components/assistant/FaktikMount'
import '../globals.css'

const dmSans = DM_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-dm-sans', display: 'swap' })

export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }))
}

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'meta' })
  const og = COUNTRIES[LOCALE_DEFAULT_COUNTRY[locale]].formatLocale.replace('-', '_')
  return {
    metadataBase: new URL('https://fakturo.online'),
    robots: isIndexableLocale(locale) ? { index: true, follow: true } : { index: false, follow: true },
    title: t('title'),
    description: t('description'),
    manifest: '/manifest.webmanifest',
    // Veřejné ověřovací kódy vyhledávačů se nastavují v prostředí Vercelu.
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
      other: {
        ...(process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : {}),
        ...(process.env.SEZNAM_SITE_VERIFICATION ? { 'seznam-wmt': process.env.SEZNAM_SITE_VERIFICATION } : {}),
      },
    },
    appleWebApp: { capable: true, title: 'Fakturo', statusBarStyle: 'default', startupImage: startupImages },
    icons: { icon: '/icon.png', apple: '/icons/apple-touch-icon.png' },
    openGraph: { siteName: 'Fakturo', locale: og, type: 'website' },
    twitter: { card: 'summary_large_image' },
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  interactiveWidget: 'resizes-content',
  // Stejná barva jako horní lišta appky — nainstalovaná appka a prohlížeč na mobilu splynou s obsahem.
  themeColor: '#fffcf6',
}

export default async function LocaleLayout({ children, params: paramsPromise }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await paramsPromise
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const messages = await getMessages()

  return (
    // Clerk je jen v layoutech appky a přihlášení (AppClerkProvider) — veřejný web ho nenačítá.
    <html lang={locale}>
      <head><style dangerouslySetInnerHTML={{ __html: PWA_LAUNCH_CSS }} /></head>
      <body className={`${dmSans.className} ${dmSans.variable} bg-slate-50 text-slate-900 antialiased`}>
        {/* Každá skupina stránek si přidává vlastní překlady; sem patří jen to, co je všude. */}
        <NextIntlClientProvider messages={pick(messages, ['common', 'country', 'consent', 'support'])}>
          <PwaLaunchScreen />
          <CursorPreferenceLoader />
          <ToastProvider><ConfirmDialogProvider>{children}</ConfirmDialogProvider></ToastProvider>
          <CountryChooser />
          <SiteAnalytics />
          <ServiceWorkerRegister />
          <FaktikMount locale={locale} />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
