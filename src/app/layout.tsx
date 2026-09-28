import type { Metadata, Viewport } from 'next'
import { DM_Sans } from 'next/font/google'
import { ToastProvider } from '@/components/Toast'
import { CursorPreferenceLoader } from '@/components/CursorPreferenceLoader'
import { SiteAnalytics } from '@/components/consent/SiteAnalytics'
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister'
import './globals.css'

const dmSans = DM_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-dm-sans', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL('https://fakturo.online'),
  title: 'Fakturo – Online fakturace',
  description: 'Profesionální fakturace pro freelancery a malé firmy.',
  manifest: '/manifest.webmanifest',
  // Ověření vlastnictví v Google Search Console a Bing Webmaster Tools — kód se vloží do proměnné ve Vercelu.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
  },
  appleWebApp: {
    capable: true,
    title: 'Fakturo',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/icon.png',
    apple: '/icons/apple-touch-icon.png',
  },
  openGraph: {
    siteName: 'Fakturo',
    locale: 'cs_CZ',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  interactiveWidget: 'resizes-content',
  // Stejná barva jako horní lišta appky — nainstalovaná appka a prohlížeč na mobilu splynou s obsahem.
  themeColor: '#fffcf6',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Clerk je jen v layoutech appky a přihlášení (AppClerkProvider) — veřejný web ho nenačítá.
    <html lang="cs">
      <body className={`${dmSans.className} ${dmSans.variable} bg-slate-50 text-slate-900 antialiased`}>
        <CursorPreferenceLoader />
        <ToastProvider>{children}</ToastProvider>
        <SiteAnalytics />
        <ServiceWorkerRegister />
      </body>
    </html>
  )
}
