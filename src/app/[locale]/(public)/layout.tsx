import { hasLocale } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { SiteNav } from '@/components/layout/SiteNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { IntlScope } from '@/components/i18n/IntlScope'
import { routing } from '@/i18n/routing'
import { PUBLIC_NAMESPACES } from '@/i18n/scopes'

// Layout se renderuje souběžně se stránkou, takže si jazyk musí nastavit sám. Bez setRequestLocale
// by IntlScope (getMessages) a patička četly jazyk z hlaviček požadavku a celá veřejná část webu
// by se renderovala dynamicky při každém požadavku (Cache-Control: private, no-store) místo
// předgenerovaného HTML.
export default async function PublicLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (hasLocale(routing.locales, locale)) setRequestLocale(locale)
  return (
    <IntlScope namespaces={PUBLIC_NAMESPACES}>
    <div style={{ background: '#ffffff', minHeight: '100vh', fontFamily: 'var(--font-dm-sans), -apple-system, system-ui, sans-serif', WebkitFontSmoothing: 'antialiased' as const, color: '#0c0c0e' }}>
      <SiteNav />
      <main>{children}</main>
      <PublicFooter />
    </div>
    </IntlScope>
  )
}
