import { SiteNav } from '@/components/layout/SiteNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { IntlScope } from '@/components/i18n/IntlScope'
import { PUBLIC_NAMESPACES } from '@/i18n/scopes'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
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
